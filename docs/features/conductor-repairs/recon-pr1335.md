# PR 1335 (cursor/plugins) and the changes `pstack.ts` needs

Evidence tags: **[M]** measured (I ran it), **[V]** verified (a source says so), **[I]** inferred. Scratch clones and the saved diff are in `/tmp/claude-1000/-home-deadmade--t3-worktrees-dead-claude-skills-conductor-repairs-3ef6daf646cf973b/06c35c87-2219-4cf0-9be5-3ba870f4e47e/scratchpad/` (`sim-up/`, `sim.sh`, `pr1335.diff`). I changed nothing in the worktree.

## 1. State and merge outlook

- **State** [V]: OPEN, not a draft, not merged. The title is "refactor(pstack): fold principle-* skills under poteto-mode/references". The author is `repparw` (association NONE), from the fork `repparw/plugins`, branch `pstack/fold-principle-skills-under-poteto-mode`. Head is `13175d0b244cacaacc20ecd59c84e9a4425fb3df`, one commit. The PR changes 107 files (+230/-229), with 59 modified and 48 renamed.
- **Last activity** [V]: `createdAt` and `updatedAt` are both 2026-11-24T18:51:17Z, so nothing for 7 days. There are 0 reviews, 0 comments, 0 review comments, 0 requested reviewers, no labels and no check runs. The mergeable state is "unstable", which here means no checks reported. `mergeable` is MERGEABLE and `maintainer_can_modify` is true.
- **Branch drift** [M]: compared with main (`eb55343ae3`, 2026-11-30), the branch is "diverged": 1 ahead, 15 behind. The merge base is `ca782ed8`.
- **Signs of merge or close**: there is no direct sign either way.
  - **Merges** [M]: all 9 merged pstack PRs among the latest 100 closed upstream PRs are by `poteto` (COLLABORATOR). None of the latest 100 closed PRs matching pstack/dyl was merged by anyone else.
  - **Closures** [M]: external pstack PRs are routinely closed unmerged: #1323, #1322, #1315, #1287, #1241, #1190, #1182 and #1144.
  - **Backlog** [M]: about 50 external pstack PRs are open and untouched.
  - **Conflicting PR** [V]: open PR #1363 adds `pstack/skills/principle-know-what-isolation-shares/SKILL.md` at the old top-level path. It would collide with this fold.
  - **My read** [I]: merge is possible but unlikely without a maintainer picking it up. Closure is equally unsignalled.

## 2. Path moves

- All 24 principle skills move the same way [V, PR file list]:
  - `pstack/skills/principle-<n>/SKILL.md` becomes `pstack/skills/poteto-mode/references/principle-<n>/SKILL.md`.
  - The generated `harness/pstack/claude-code/skills/...` copies move identically.
  - The principle directories contain only `SKILL.md` [M, `ls-tree`].
- The 24 are: attack-the-premise, boundary-discipline, build-the-lever, encode-lessons-in-structure, exhaust-the-design-space, experience-first, explain-the-number, fix-root-causes, foundational-thinking, guard-the-context-window, laziness-protocol, make-operations-idempotent, migrate-callers-then-delete-legacy-apis, minimize-reader-load, model-the-domain, never-block-on-the-human, outcome-oriented-execution, prove-it-works, redesign-from-first-principles, separate-before-serializing-shared-state, sequence-verifiable-units, subtract-before-you-add, test-behavior-not-implementation and type-system-discipline.
- At the PR head, `pstack/skills/` has 0 `principle-*` directories [M]. On main it has 24.
- The GitHub file list shows `principle-type-system-discipline` renamed in both directions between `pstack/` and `harness/`. That looks like a rename-detection artifact of identical content [I].

## 3. Frontmatter

- The principle files stay full `SKILL.md` files [M].
  - I fetched all six we vendor at the PR head. Each keeps `name: principle-<n>`, a `description`, and `disable-model-invocation: true`.
  - They are not plain reference files. They stop being top-level skills only because of where they sit.
- PR body [V]: "Fold the 24 `principle-*` leaf skills under `pstack/skills/poteto-mode/references/` so they stop adding top-level skill-discovery metadata overhead while preserving full progressive disclosure inside `poteto-mode`."
- Direct `/principle-<name>` invocation is removed [V, PR body "Blast Radius"].

## 4. How other files reference principles after the PR [V, diff]

- **Sibling skills** (arena, figure-it-out, no-comments, show-me-your-work, typescript-best-practices):
  - Before, the form was `the **prove-it-works** principle skill`.
  - After, it is a relative markdown link: `the [prove-it-works](../poteto-mode/references/principle-prove-it-works/SKILL.md) principle`.
  - `no-comments:22` uses link text `[principle-fix-root-causes](...)`.
- **poteto-mode** (`SKILL.md`): "Each leaf lives at `references/principle-<title>/SKILL.md` from this file". One entry reads `(\\`references/principle-sequence-verifiable-units/SKILL.md\\`)`.
- **Playbooks**: `[sequence-verifiable-units](../references/principle-sequence-verifiable-units/SKILL.md)`.
- **dyl-mode**: `../poteto-mode/references/principle-<name>/SKILL.md`.
- **poteto-help**: "They are not top-level skills and have no slash command."
- **explain-the-number** [V, diff]: the only principle file with content changes (1 line). Its link changes from `../benchmark-checklist/SKILL.md` to `../../../benchmark-checklist/SKILL.md`. It is in `SKIPPED`, so it is irrelevant to us.
- **Untouched skills** [M]: on main today, `architect`, `how`, `why`, `interrogate`, `bro`, `recall`, `blast-radius`, `unslop` and `technical-writing` contain no "principle" text at all. Our vendored pin `6b03002` (2026-11-06) is 115 commits behind main [M]. Our pack's `architect` still names principles, but upstream main's no longer does.

## 5. Do our six change content?

No [M]. The git blob SHAs of the six `principle-*/SKILL.md` files are identical between main `eb55343` and the PR head. Across all 24, only `explain-the-number` differs. The six contain no markdown links and no `poteto-mode` text [M, grep]. So no content rewrite is needed for them, only a path change.

## 6. What breaks in `pstack.ts` once it lands

I simulated the adapter's sparse patterns and existence check against both revisions with `sim.sh` [M].

1. **`SKILLS` (lines 23-28) feeding the `sparseClone` paths (line 179)**: the `/pstack/skills/principle-*/` patterns match nothing at the PR head. `poteto-mode` is not checked out [M].
2. **Existence check (lines 184-187)**: all six `pstack/skills/principle-*/SKILL.md` files are missing at the PR head [M]. The first one trips line 186: `upstream pstack/skills/principle-separate-before-serializing-shared-state/SKILL.md not found (renamed or removed?)` [I, from code]. The sync dies before staging.
3. **Staging copy (line 207)** would throw ENOENT if it were reached [I].
4. **`SKIPPED` principle entries (45-61, 70) and the `NEW` scan (193-202)**: the entries become inert. The scan only lists `pstack/skills/`, so a new upstream principle under `references/` would never be reported [I].
5. **`GUARD` (line 76, `poteto-mode`)**: five new lines contain `../poteto-mode/references/...` and would trip it: `arena:18`, `arena:38`, `arena:44`, `no-comments:22`, `show-me-your-work:53` (PR-head line numbers) [M for presence, I for the regex firing]. Today those lines are name-only. The adapter fails with "Cursor-specific text survived the rewrite".
6. **`SKILL_NOTE` (line 149)**: "principle skills: `${CLAUDE_SKILL_DIR}/../principle-<name>/SKILL.md`" stays true only if our vendored layout stays flat. If it stays flat, the new relative links dangle until rewritten [I].
7. **Consumers of the flat layout outside the adapter** [V]:
   - `sources.ts:212` has `count('pstack-picks skills', skillCount(...), 18)`. `skillCount` counts one level, so a nested layout would give 12.
   - `plugins/flows/steps/seams.toml:4-5` `uses = ["pstack-picks:principle-redesign-from-first-principles", "pstack-picks:principle-boundary-discipline"]` is resolved by `checkUseNames` in `scripts/flows-uses.mjs`, which needs `skills/<name>/SKILL.md`.
   - `seams.toml:15` has `<!-- overrides pstack-picks/skills/principle-redesign-from-first-principles/SKILL.md: "..." -->`, which `checkOverrides` requires to be a file.
   - `plugins/flows/README.md` lines 41, 86 and 107 list the principle paths.
   - `plugins/flows/skills/review-code/references/harden-all.md:26` names `principle-boundary-discipline`.
   - All of these keep working if the output stays flat. All break if it nests.
8. **Already broken regardless of this PR** [M, existing flow.md and my sim]: the sync is already red (issue #167). Main trips `GUARD` on `no-comments:19` and `arena:17`, and has the new `reframe` skill in neither list.

## 7. Smallest change that works before and after (A)

Not applied. About 8 lines:

```ts
// PR 1335 (open) folds principles under poteto-mode/references; read either place, vendor flat.
const FOLDED = 'poteto-mode/references';
const places = (s: string) => (s.startsWith('principle-') ? [s, `${FOLDED}/${s}`] : [s]);
const upstreamDir = (UP: string, s: string) =>
  places(s)
    .map((p) => join(UP, 'skills', p))
    .find((d) => existsSync(join(d, 'SKILL.md')));
```

- **Sparse paths** (line 179): replace `...SKILLS.map((s) => \\`/pstack/skills/${s}/\\`)` with `...SKILLS.flatMap((s) => places(s).map((p) => \\`/pstack/skills/${p}/\\`))`. Patterns that match nothing are harmless [M]: on main with both pattern sets, only the old path is present and nothing errors.
- **Existence check** (184-187): `if (!upstreamDir(UP, s)) fail(...)`.
- **Staging copy** (207): `cpSync(upstreamDir(UP, s)!, join(STAGE, 'skills', s), { recursive: true })`. Output stays `skills/principle-<n>/`, so `SKILL_NOTE`, the count of 18, `seams.toml`, the overrides marker and the README tree are untouched.
- **One REWRITES entry**: `[/\\.\\.\\/poteto-mode\\/references\\/(principle-[a-z-]+\\/SKILL\\.md)/g, '../$1']`. It turns the new links into the flat `../principle-x/SKILL.md` and clears the `GUARD` hits. It does nothing before the PR.
  - Links to principles we don't vendor (prove-it-works, encode-lessons-in-structure) would still dangle. That belongs to the planned dangling-names repair.
- **Optional, not in the minimum**: scan `ls-tree -d pstack/skills/poteto-mode/references/` for unknown `principle-*` and `sparse-checkout add` those paths before `description()`. This restores new-principle reporting.

## 8. Smallest change that works only after it (B)

- Split the six names into `PRINCIPLES`.
- Use `/pstack/skills/poteto-mode/references/${p}/` for the sparse patterns.
- Check existence at `UP/skills/poteto-mode/references/p/SKILL.md`.
- Copy that directory to `STAGE/skills/p`.
- Add the same link rewrite.

This is about the same size, but it breaks against today's main and any pre-PR `--ref`.

## 9. Pick: A

- **Merge is unlikely and the PR is stalled.** B would break the sync against today's main for a layout that may never exist, and A costs about the same.
- **A can be tested now.** `sparseClone`'s `--ref <40-hex>` path works for the PR head: clone, `fetch origin 13175d0b...` and detached checkout all succeed [M, `sim-ref`]. So `npm run sync -- preview pstack-picks --ref 13175d0b244cacaacc20ecd59c84e9a4425fb3df` exercises the new path, and plain `preview` exercises the old one. I did not run the adapter itself, because `preview` could write into the worktree.
- **A keeps every consumer working.** Flat output leaves `seams.toml`, `flows-uses.mjs`, the README tree, `SKILL_NOTE` and the count of 18 unchanged.
- **Its cost is small.** If the PR is closed unmerged, the second path in `places` is dead code, removable in one line.
- **Deferring has a price.** If we wait for the PR to land, the weekly sync turns red again the moment it does. The sync is already being repaired under #167, so the extra lines are cheap to add now.
