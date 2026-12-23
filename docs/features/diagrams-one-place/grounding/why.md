# Why the diagram skills are built the way they are

Labels: **measured** = I ran it. **verified** = read at file:line or in a commit. **inferred** = my reading.
Read-only run: I changed nothing but this file. I ran `gh`, `git show`, `du`, and `npm pack mermaid@13.0.0` into the
scratchpad. I ran no build and no test.

## Short answer

1. Both skills install npm packages into `~/.cache/dead-agent-skills/` at first use. The plugin tree never gets
   `node_modules`. Reasons: size (diagrams about 150 MB when decided, 394 MB now), "not shipped" licence and
   alpha-library choices (bpmn), and a plugin is a copied folder that Claude Code does not `npm install`.
2. The Mermaid page loads Mermaid and marked from jsDelivr because the run chose a small page with no bundle in git. The
   cost (Dependabot cannot read the URL) was written down at the time and accepted.
3. bpmn is in `default/` because the user said it must be on every machine, with nothing to pick. Nobody compared
   "bpmn in flows" against it.
4. A merge into one place was planned once (`docs/features/diagrams-in-one-place/`), paused at its grill, and never
   committed. No document I could read rejects it. The user postponed it for the theme.
5. PR #262 is red now, for three separate reasons. Mermaid 13 is the main one. See the last section.

## 1. Why packages are installed at run time into a cache

**diagrams, 2026-11-08, run `remove-cockpit-light-pictures` (#133, 1c73c11d).** Verified in its spec
(`git show 1c73c11d:docs/features/remove-cockpit-light-pictures/spec.md`, line 19): the checker runs `mermaid.parse`
under jsdom from "a small npm project (`package.json` and `package-lock.json`, installed into the user's cache folder,
never into the plugin)". Reasons in that run:

- The user first wanted no new ecosystem. Quote (flow.md, line 133 of that file): "im not really happy with vendoring
  more and more different eco systems", and "could we use pythons uv eco system that we already rely heavily on?".
- The build measured that the Python parser knew only seven diagram types. The user then chose: "Full Mermaid via npm"
  (flow.md line 195), "accepting the npm packages (about 149 MB and 118 packages in the cache, measured in a scratch
  install)".
- The cache folder is outside the plugin so the plugin folder stays clean. A fix round made the folder absolute and
  refreshed `parse.mjs` on every run (flow.md line 181).
- The run's own risk list (spec, line 164): "npm must be installed ... Where it is missing, or the first install (about
  150 MB, at the first gate) fails or runs offline, the syntax check is skipped with a `not parser-checked` warning".

**bpmn, 2026-12-16, run `bpmn-skill` (#252, 559c7380).** Verified in ADR 0020 (`docs/adr/0020-...md`): "All are
downloaded from npm at exact versions and are not shipped in this repository." The run notes (deleted in 051048c5, read
with `git show 559c7380:docs/features/bpmn-skill/flow.md`, around line 136) add: "libavoid-js: LGPL-2.1-or-later,
WebAssembly ... Used unmodified and downloaded from npm, not shipped in this repository." So the licence is one stated
reason for not shipping. The same notes say the pattern was copied from diagrams: "The diagrams skill installs its pinned
npm packages into a user cache folder at first use; plugins can't import from each other, so only its pattern can be
copied" (line 38). That is why `findNpm` and `cacheDir` exist twice (verified, `check.mjs:113,151`, `draw.mjs:38,50`;
the shared-theme grounding at `sharing.md:199` also calls it an "unsynchronised copy" with no test).

**Why not ship `node_modules` in the package: inferred.** No document states it for these two skills. What the repo does
say: a plugin installs as its own folder copied whole (ADR 0018, lines about the Claude Code cache); binaries are the one
thing that ships inside packages, and only at release, in `libexec/` (ADR 0018; `scripts/place-binaries.mjs`). Nobody
considered putting the npm trees there. 394 MB would not fit that idea (measured below).

Sizes now (measured, `du -sh ~/.cache/dead-agent-skills/*`): `diagrams-node` 394 MB, `bpmn-node` 34 MB (two hash
folders, 17 MB each).

## 2. Why the page loads Mermaid from a CDN

Verified, same spec (line 138): "The page loads Mermaid and the markdown library from a CDN at exact versions held as
constants in `render.mjs`; they are bumped by hand, since Dependabot cannot read them." The spec's own risk list (line 163) names the drift: the checker's Mermaid and the page's Mermaid "are separate pins and can drift apart ... the page
marks any diagram Mermaid rejects with a visible error box as a second net."

No option "inline the Mermaid bundle" appears in what I could read. The earlier cockpit had vendored mermaid, marked and
DOMPurify (cockpit-harness notes, `git show 1c73c11d^:docs/features/cockpit-harness/flow.md` line 54); the user disliked
vendoring more (quote above). Inferred: the CDN was the choice that avoids a vendored bundle in git, and that is the
reason it was written down as "by hand".

Known weak points, all verified from the same run's review
(`git show 1c73c11d:docs/audits/2026-11-08-review-remove-cockpit-light-pictures.md`):

- Finding 5: the page is blank offline, and in a preview that blocks jsDelivr.
- Finding 6: no integrity check and no content security policy on the CDN scripts. Suggested "later, SRI or inlined
  bundles". Not done.
- Finding 14: nothing tied the page's version to `package.json`. A test was added (`405ed2b9`, #182).

The gate page (`gate-page.mjs`, #222, 96081d2d) is the other answer in this repo. Verified in
`references/gate-page.md`: "Nothing is downloaded or installed, and no other program starts", and a test fails if its
module graph loads an npm package or `node:child_process` (`gate-page.test.mjs:429-455`, per
`shared-theme/grounding/sharing.md`). Why it was built that way is not written down beyond that; inferred: ADR 0019's
gates must always show, so the page cannot depend on a download.

## 3. Why bpmn is in the default bundle and not in flows

Verified, spec of `bpmn-skill` (`git show 559c7380:docs/features/bpmn-skill/spec.md`):

- G4: "It is there on every machine, with nothing to pick in the installer."
- R7: "Given Claude Code or Codex with the default bundle, when an agent is asked for a BPMN diagram, then it has the
  skill without the user having picked anything."
- Non-goal: "Replacing the Mermaid pictures that flows draws for specs and plans."
- Flow notes: "Agents edit the diagrams, no person does. The skill must be on every machine, not optional."
- The user's reason for the skill (2026-12-16): at work they must draw the process "for dummies who dont know the
  process" (request quote, flow.md line 11).

flows is a set of conductors for repository work. bpmn is a business-process tool for any project. Inferred: that is why
it did not go there. I found no sentence that weighs "flows vs default". It also ships as `plugins/default/skills/bpmn`
with the `dead-skills` bundle (`plugins/default/plugin.json` changed in #252).

## 4. Was a merge or bundling considered?

- **Merge of the two skills into one place: planned, not rejected.** `shared-theme/spec.md` lines 25-26 (verified):
  "A dark version of BPMN pictures: the diagrams merge (`diagrams-in-one-place`) settles it." and "Moving the diagram
  tools into one plugin: the diagrams merge follows this work and takes the theme like any other part." The shared-theme
  flow.md (lines 86-91) records the order. Quote from the user, 2026-12-20: "I first wanted to build this and then the
  merge". That folder `docs/features/diagrams-in-one-place/` was untracked and in `phase: grill` with both gates empty
  and no decisions (`shared-theme/grounding/sharing.md:219-223`). It is not in this worktree and I found it nowhere on
  disk (`find /`). Its planned design, as quoted in `sharing.md:81,200-206,225-235`: one `lib/` for "the package install,
  the browser and the look" (`plan.md:5-8`), "one shared look" (G3, R7), the aim to remove the copied `findNpm` and
  `cacheDir`. Its own `wiring.md:25-28` still said plugins cannot import each other, so a shared lib has to live inside
  one plugin. That is a blocker for any design that keeps bpmn in `default/` and Mermaid in `flows/` (inferred from the
  quotes; I did not read the file itself).
- **A cross-plugin shared file: no pattern exists** (verified, `sharing.md:81,133,202`). The theme work chose a generated
  copy per part instead (ADR 0024, `scripts/theme-copies.mjs`).
- **Bundling the CDN scripts or the npm trees: no record of a rejected option.** Only audit finding 6's "later, SRI or
  inlined bundles" (above).
- **Dropping the Mermaid page:** the 0.7.0 slim run looked at it (`slim-0-7-0/grounding/content.md:378-384`: "The Mermaid
  page is the heavy half: 4,074 lines ... Verdict: owner decides") and the owner kept it. Verified, `slim-0-7-0/flow.md`
  line 85: "Picked: keep csharp-skills, postgres, http-runner, /review-code all, the Mermaid picture pages and the installer's
  clean slate" (2026-12-19).
- **Options rejected inside bpmn (ADR 0020):** an MCP server around an editor, existing short formats, bpmnlint, the layout
  library alone, tramito-layout, yet-another-bpmn-auto-layout. None is about where the files live.

## 5. What the user said (quotes with their place)

- "im not really happy with vendoring more and more different eco systems": `remove-cockpit-light-pictures/flow.md` line
  133 (commit 1c73c11d).
- "could we use pythons uv eco system that we already rely heavily on?": same file, same line.
- "Full Mermaid via npm": same file, line 195.
- "I first wanted to build this and then the merge": `docs/features/shared-theme/flow.md` line 88 (commit e0941698).
- "that sounds great": same file, about line 117, about leaving dark BPMN pictures to the merge.
- "we really need to make sure that agents actually can see the stuff": bpmn flow.md line 105 (559c7380). This is why
  `picture.mjs` needs an installed browser.
- "ship it": bpmn flow.md, on the four sample pictures.
- Today's request (flow.md of this run): "one place one thing where mermaid, bpmn everything goes and I also dont want to
  pull anything in the scripts everything in package.json!!!!"

## 6. Bugs and costs that come from the current shape

All verified unless marked.

1. **Dependabot Mermaid bump fails CI.** PR #207, 2026-12-03: `AssertionError: page must load mermaid@12.4.0`
   (`render.test.mjs:521`). Cause: `MERMAID_URL` at `render.mjs:12` is a constant Dependabot cannot read. Fixed by hand in
   b86ed5b0; written up in `docs/solutions/dependabot-mermaid-bump-fails-page-must-load-mermaid.md`. That note says "a red
   `test` job on a Dependabot PR under `plugins/flows/skills/diagrams/` is this, until shown otherwise". AGENTS.md still
   lists the CDN pin and the two skill packages among "update by hand" items. `docs/history.md` line 40: "The second
   place still needs an update by hand." Also a second hidden pin: `cardFor` parses Mermaid's internal element id.
2. **Two versions of jsdom.** The root `package.json` has `jsdom 31.3.0` (dev dependency) while the skill pins `31.2.0`
   (verified, `package.json:38` and the skill's `package.json`). PR #262 would move the skill to 31.3.0.
3. **Shared cache thrash across worktrees (diagrams only).** Verified, `docs/components/flows.md:293-296`: "All
   checkouts share that folder: running the tests in a worktree whose `package.json` or `outline.mjs` differs installs it
   again (minutes, about 350 MB), and so does the next run elsewhere." Cause in code: `check.mjs:159-190` keeps one
   `diagrams-node` folder with one `stamp`; the hash covers four files including the two scripts. Audit finding 10
   (2026-11-08) flagged that a script change alone reinstalls 150 MB and that offline `npm ci` deletes the working
   `node_modules` and then fails. bpmn does not have this: it keys a folder on the hash of the two package files and moves
   a finished install into place (`draw.mjs:58-95`), so worktrees do not fight.
4. **Slow installs.** Measured by the faster-tests run (verified, `docs/components/ci.md:10-11`, `faster-tests/flow.md`):
   the diagrams install took 74-128 s on the Windows runner (97-128 s in one measure), bpmn 10.6-12.9 s. Cold install
   "155-271 s" on Windows made `check.test` end last in 8 of 8 runs. Fix in #276 (6241091c): restore both installs from
   the Actions cache and install them first with `scripts/install-skill-packages.mjs`. Locally, tests skip when the install
   is missing, and "a failed install silently skips its tests" for diagrams (flow.md line 45). Cold offline run with an
   empty cache waits about 80 s longer (flow.md, review item 7).
5. **Offline and sandbox.** The checker degrades to `warning: not parser-checked: <reason>` and the outlines to
   `not outlined: <reason>` (verified, SKILL.md and flows.md). bpmn fails with a message: "Either there is no network, or a
   sandbox blocks it" (`draw.mjs`). The bpmn plan noted that Codex's sandbox has no network by default (flow.md, plan
   review item 2). The Mermaid page is blank offline (audit finding 5).
6. **Duplicated helpers.** `findNpm` and `cacheDir` are pasted in both skills with no test keeping them equal
   (`sharing.md:199`).
7. **bpmn-auto-layout is an alpha, pinned and ignored by Dependabot** (`.github/dependabot.yml`, `ignore:`; ADR 0020).
   Its reason: 1.3.0 drops all organisations but the first.

## 7. Dependabot PR #262: red now, and why

Measured with `gh pr view 262` and `gh run view 50795158632 --log-failed` (run on head `c0f2f3fe`, 2026-12-21).

- State: open, created 2026-12-20, title "fix(deps): bump the diagrams group across 1 directory with 4 updates".
- Bumps: jsdom 31.2.0 to 31.3.0, **mermaid 12.4.1 to 13.0.0**, tree-sitter-c-sharp 0.24.0 to 0.25.0, web-tree-sitter 0.27.2 to
  0.27.3. One commit.
- Checks: `test (ubuntu-latest)` FAILURE, `test (windows-latest)` FAILURE, `skills` SUCCESS, `typed-title` SUCCESS. Same
  11 failing tests on both.

Three causes:

1. **Mermaid 13 removed `mermaidAPI`.** 9 failures in `check.test.mjs` (e.g. "passes the four api-mcp diagrams", "fails a
   syntax error", "works from another working directory") and the `parseDiagrams ... overviews` test in
   `outline`/`render` tests. Message: `Cannot read properties of undefined (reading 'getDiagramFromText')`.
   `parse.mjs:24` calls `mermaid.mermaidAPI.getDiagramFromText`. I ran `npm pack mermaid@13.0.0` and read
   `dist/index.d.ts` lines 2-4: "The v12 `mermaidAPI` object is removed (R-API-5)." `getDiagramFromText` appears nowhere in
   the 13.0.0 package. This is a code change, not a version string: the checker needs another API (`mermaid.parse`, or the
   new one).
2. **The page's CDN pin.** `render.test.mjs:517`: `page must load mermaid@13.0.0`. This is the known Dependabot case
   (section 6.1). It also means the page's `cardFor` and Mermaid-internal element id (`${diagramId}-flowchart-${id}-${counter}`)
   would need a recheck against 13, because 13 is a rewritten core (inferred from the changed API).
3. **tree-sitter-c-sharp 0.25.0.** One failing test: "a C# file-scoped namespace names the declarations after it". The
   outline now returns only the `namespace Demo` entry, and not `Demo.Runner` and `Demo.Runner.Run`. Inferred: the 0.25
   grammar changed the node shape for file-scoped namespaces, so `outline.mjs` misses the class and method.
   I did not run the grammar.

jsdom 31.3.0 and web-tree-sitter 0.27.3 caused no failure I could see. So a merge of #262 as is would break the checker.
Cheap action if you only want the PR green: split the group, take jsdom and web-tree-sitter, and hold Mermaid 13 and the
C# grammar until the code is ported.

## 8. Facts to carry into the design (for the next step)

- The one thing both skills do that a `package.json` in the repo would replace is `npm ci` into a cache (verified, two
  copies). Mermaid and marked are not in any `package.json` for the page: they are two URL constants (`render.mjs:11-13`,
  verified in `shared-theme/grounding/surfaces.md:66`).
- A shared lib across plugins is not possible by import (`sharing.md:81,133`). That is also why the theme went out as
  generated copies. Any merge has to put both skills into one plugin, or copy files at build time, or let a package
  (npm) carry the code.
- The release branch only ships binaries into `libexec/` (ADR 0018). Nobody shipped npm trees in a package. Size is
  394 MB + 34 MB today (measured), and `libavoid-js` is LGPL (verified, bpmn notes).
- The cache location `~/.cache/dead-agent-skills/` is outside the repo, shared by all worktrees. Only diagrams has the
  thrash.
- No source I could read gives a reason against inlining Mermaid. The only cost on record is size and "vendoring more
  ecosystems" (the user's words).
- I could not read `docs/features/diagrams-in-one-place/` (not on disk). Ask the user, or check the machine that had
  it, before assuming its decisions are lost.
