# Stale path check: plan

<!-- glance -->

```
Plan: Stale path check: plan · 1 tasks · ~150 lines · 6 files
 1  [1 Check the paths in the …]

#  does                                                          files  adds                            size
1  Makes the Node tests fail when a document names a file that…  6      `scripts/doc-paths.mjs`, expo…  ~150
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                            | what                                                                                                                                                 | req                |
| --------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| entry point     | `scripts/test.mjs:10`                                            | The Node tests find the new test by its name; `npm test` and the required checks on Linux and Windows run it.                                        | R1                 |
| new file        | `scripts/doc-paths.mjs`                                          | Reads the documents, finds the paths and returns one line per path that names nothing.                                                               | R1, R2, R3, R4, R5 |
| new file        | `scripts/doc-paths.test.mjs`                                     | Checks this repository, and the rules on a small made-up one.                                                                                        | R1, R2, R3, R4, R5 |
| module touched  | `docs/solutions/agent-browser-install-never-retried.md:3`        | Names a file that was replaced.                                                                                                                      | R4                 |
| module touched  | `docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md:10` | Names a file that is gone on purpose.                                                                                                                | R4                 |
| module touched  | `docs/components/ci.md:95`                                       | Says what the checks cover and which ones the weekly sync skips.                                                                                     | R6                 |
| module touched  | `docs/history.md:119`                                            | The parked idea; its row goes, because it is done.                                                                                                   | R6                 |
| must not change | `scripts/check-repo.mjs:78`                                      | The weekly sync runs it and opens no pull request when it fails, so the new check stays out of it.                                                   |                    |
| must not change | `.github/workflows/sync.yml:78`                                  | The sync runs the repository checks only.                                                                                                            |                    |
| must not change | `scripts/flows-uses.mjs:153`                                     | The check of pack paths in flows' own texts stays as it is.                                                                                          |                    |
| must not change | `docs/components/flows.md:98`                                    | Three of today's hits for a full-path rule are on this page (lines 98, 195 and 299). All are right as short paths. An open branch changes this page. |                    |
| must not change | `AGENTS.md:144`                                                  | One more such hit, also right as a short path. An open branch changes this page.                                                                     |                    |

### Flow

```flow
you   @1,1 You                                   {stage 1}
test  @2,1 Node tests | npm test and CI          {stage 1}
docs  @3,1 Document paths | doc-paths.mjs        {key, new, stage 2}
git   @3,2 Files here | git ls-files, on disk          {stage 2}
red   @4,1 Red run | document, line, path        {stage 3}
you -> test: run                                 {hot, stage 1}
test -> docs: this repository                    {new, hot, stage 2}
git -> docs: what exists                         {new, stage 2}
docs -> red: a path names nothing                {new, hot, stage 3}
stage 1: npm test and the pull request's checks start the Node tests.
stage 2: The new test takes the list of tracked files and reads the documents among them.
stage 3: A path that names no file fails the run, with the document, the line and the path.
```

### Files

```files
+ scripts/doc-paths.mjs  finds the paths in the documents that name nothing
    + pathProblems  one line per path that names no file, and per unused exception
+ scripts/doc-paths.test.mjs  checks this repository and the rules
~ docs/components/ci.md  what is read, what is skipped, and how to name a file that is gone
~ docs/history.md  the parked idea's row goes
~ docs/solutions/agent-browser-install-never-retried.md  names the old file without its folder
~ docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md  names the old file without its folder
```

### Seams

- Which files git tracks: resolved in `scripts/doc-paths.test.mjs` from `git ls-files`; which of them are on disk: in `scripts/doc-paths.mjs`; never seen by `scripts/check-repo.mjs`.
- Which documents count, what is a path, what may be missing: resolved in `scripts/doc-paths.mjs`; never seen by
  `scripts/test.mjs` or `scripts/flows-uses.mjs`.

### Decisions

- **D1** Which paths does the check read? → Full and short ones: a path that ends like a file (`core/tools.ts`), and one that starts at a top folder of the repository and closes with `/` or whose last part is `LICENSE`. It passes when a file or folder here has that path or that ending. (The user, 2027-01-01; corrected after the plan review so that branch names stay out.)
- **D2** How does a page name a file that is gone on purpose? → By its file name alone; the check reads only names with a folder. (The user, 2027-01-01.)
- **D3** Which documents does it read? → `docs/` without `docs/features/` and `docs/audits/`, the READMEs of our plugins and tools, and the documents at the top of the repository without `CHANGELOG.md`: 81 today. (The worker's call.)
- **D4** Where does it run? → In the Node tests, not in `check-repo.mjs`: the weekly sync runs the latter and, when it fails, reports an issue and opens no pull request, so a page could not be corrected there. The commit hook runs both when a commit holds code. (The worker's call.)
- **D5** What may be missing? → A list of 11 beginnings in the script, such as `.claude-plugin/`, `lib/` and `agents/openai.yaml`. An entry no document needs fails the check. (The worker's call.)
- **D6** Which files count as there? → Those that git tracks and that are on disk, so a new file counts after `git add` and a deleted one is gone at once. (The worker's call, corrected after the plan review.)
- **D7** What happens where git can't list the files? → The test that checks this repository skips when git fails or lists nothing, as in a mutation run's copy, which lies in `.stryker-tmp/` inside the checkout; the tests of the rules still run. (The worker's call, corrected after the plan review.)

## Global Constraints

- Which files git tracks: resolved in `scripts/doc-paths.test.mjs` from `git ls-files`; which of them are on disk: in `scripts/doc-paths.mjs`; never seen by `scripts/check-repo.mjs`.
- Which documents count, what is a path, what may be missing: resolved in `scripts/doc-paths.mjs`; never seen by
  `scripts/test.mjs` or `scripts/flows-uses.mjs`.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- No new dependency. No change to `AGENTS.md`, `docs/components/flows.md`, `scripts/check-repo.mjs` or the workflows.
- No cargo build. One build or `npm test` at a time. Remove temporary folders when done.
- Commit messages are one sentence without co-author lines; stage by name.
- The line numbers in this plan are those of origin/main 697b8539, where the branch starts.

## Test seams

- `pathProblems(root, tracked, mayBeMissing)` of `scripts/doc-paths.mjs`: catches a wrong rule on a small made-up
  repository, and a stale path in this one. It misses a run in which git can't list the files: that test then skips.

## Review Focus

- A Windows checkout has CRLF: the line number must be the same. Pinned in Task 1.
- A path with `..` or with a leading `./`: the first is not read, the second is looked up without it. Pinned in Task 1.
- A run where git fails or lists nothing: the repository's own test skips instead of failing. Checked by hand in Task 1.

## Tasks

### Task 1: Check the paths in the documents

**Does:** Makes the Node tests fail when a document names a file that isn't there, and corrects the two notes that do.
**Delivers:** R1, R2, R3, R4, R5, R6, R7
**Depends on:** none
**Adds:** `scripts/doc-paths.mjs`, exported function `pathProblems`, `scripts/doc-paths.test.mjs`
**Size:** ~150

**Files:**

- Create: `scripts/doc-paths.mjs`
- Create: `scripts/doc-paths.test.mjs`
- Modify: `docs/solutions/agent-browser-install-never-retried.md`
- Modify: `docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md`
- Modify: `docs/components/ci.md`
- Modify: `docs/history.md`

**Interfaces:**

- Consumes: `vendoredPath(root)` of `scripts/test.mjs`, which returns `(path) => boolean` and needs `treefmt.toml` in `root`.
- Produces: `pathProblems(root: string, tracked: string[], mayBeMissing = MAY_BE_MISSING): string[]`.

- [ ] **Step 1: Write the failing tests** in `scripts/doc-paths.test.mjs`. A helper `check(files, mayBeMissing = [], deleted = [])` writes
      `files` (path to text) plus a `treefmt.toml` with `excludes = [\n  "CHANGELOG.md",\n  "plugins/flows/packs/**",\n]` into a
      `mkdtempSync` folder, calls `pathProblems(root, [...Object.keys(files), ...deleted], mayBeMissing)` and removes the folder.
      The helper adds `tools/installer/core/tools.ts` to `files` in every case. Where a row names no document, it is `docs/a.md`.

  | test                                                                              | document and text                                                                                                                                                      | result                                                                           |
  | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
  | a full path that names nothing is reported                                        | `docs/a.md`: ``x\n`tools/gone.mjs` ``                                                                                                                                  | `['docs/a.md:2: tools/gone.mjs names no file']`                                  |
  | the line is the same with CRLF                                                    | the same with `\r\n`                                                                                                                                                   | the same                                                                         |
  | a short path passes by its ending, and fails without one                          | `` `core/tools.ts` `crates/web-mcp/src/profile.rs` ``                                                                                                                  | only the `crates/` path                                                          |
  | an ending counts only from a folder's start                                       | `` `ore/tools.ts` ``                                                                                                                                                   | that path                                                                        |
  | a folder of the repository passes, a missing one under a top folder fails         | `` `tools/installer/` `tools/gone/` ``                                                                                                                                 | `['docs/a.md:1: tools/gone/ names no file']`, with the closing `/`               |
  | under a top folder, a name without an ending counts only with `/` or as `LICENSE` | `` `docs/evaluate-review-module` `tools/gone` `tools/gone/LICENSE` ``                                                                                                  | only `tools/gone/LICENSE`                                                        |
  | a file deleted from disk is gone, and a deleted document is not read              | `` `tools/old.mjs` ``, with `tools/old.mjs` and `docs/b.md` as `deleted`                                                                                               | only `tools/old.mjs`                                                             |
  | a line number, a range and `./` are left off                                      | `` `tools/installer/core/tools.ts:49` `core/tools.ts:4-9` `./core/tools.ts` `tools/gone.mjs:49` `./tools/gone.mjs` ``                                                  | `tools/gone.mjs` twice, without `:49` and `./`                                   |
  | what is no path is not read                                                       | `` `docs/<slug>/a.md` `docs/*.md` `origin/main` `@types/node` `lib/` `.web/` `../x/a.ts` `node tools/gone.mjs` `gone.mjs` ``                                           | `[]`                                                                             |
  | only the documents are read: the stale path of the first test in each             | `docs/features/x/a.md`, `docs/audits/a.md`, `plugins/flows/skills/fix/SKILL.md`, `plugins/flows/packs/p/README.md`, `tools/x/tests/fixtures/README.md`, `CHANGELOG.md` | `[]`                                                                             |
  | READMEs and top documents are read                                                | `README.md`, `plugins/flows/README.md`, each with the stale path of the first test                                                                                     | one line each                                                                    |
  | a path that may be missing passes                                                 | `` `lib/a.js` ``, `['lib/']`                                                                                                                                           | `[]`                                                                             |
  | an entry nobody needs is reported                                                 | no path, `['lib/']`                                                                                                                                                    | `['scripts/doc-paths.mjs: no document needs lib/ in MAY_BE_MISSING: remove it']` |

  The last test is `every path in the documents names a file`: it runs
  `spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 2 ** 26 })`, where `root` is the repository root, taken from the test file's own place (`fileURLToPath(new URL('../', import.meta.url))`), with the environment as it is
  (the commit hook's index is the right one), builds the list as `(r.stdout ?? '').split('\0').filter(Boolean)`, calls `t.skip('git lists no files here')` and returns when the status isn't 0 or the list is empty, and otherwise asserts `assert.deepEqual(pathProblems(root, tracked), [])`.

- [ ] **Step 2: Run them.** `node --test scripts/doc-paths.test.mjs`. Expected: FAIL, `Cannot find module` for
      `doc-paths.mjs`.

- [ ] **Step 3: Write `pathProblems` in `scripts/doc-paths.mjs`.** The values the tests don't fix:
  - Documents: tracked, not vendored (`vendoredPath`), and matching
    `/^(?:docs\/(?!features\/|audits\/).+|[^/]+|(?:plugins|tools)\/(?!.*\/fixtures\/).*README)\.md$/`. `vendoredPath` also leaves out `CHANGELOG.md`.
  - Path: ``/(?<!`)`(?:\.\/)?([\w.@-]+(?:\/[\w.@-]+)+\/?|[\w.@-]+\/)(?::\d+(?:-\d+)?)?`(?!`)/g``. It counts when it ends in
    `/\.[a-z]\w*$/i`, or when its first part is a top folder of `tracked` and it ends in `/` or `/LICENSE`. Both endings are
    tested with the closing `/` still there, so `.web/` is no file. A path with a `..` part never counts.
  - It exists when it equals the path of a tracked file that is on disk or of its folder, or the end of one from a folder's start. `pathProblems` first drops the tracked files that are not on disk (`existsSync`), documents included.
  - `MAY_BE_MISSING`, each matched with `startsWith`, grouped by a comment that says why. Built here: `.agents/`,
    `.claude-plugin/`, `lib/`, `node_modules/`, `reports/`. Another program's or repository's: `.antigravity-plugin/`,
    `.claude/`, `.codex-plugin/`, `agents/openai.yaml`, `chrome/`, `rules/AGENTS.md`.

- [ ] **Step 4: Run them.** Expected: all pass but the last, which reports exactly
      `docs/solutions/agent-browser-install-never-retried.md:3: tools/installer/install.mjs …` and
      `docs/solutions/claude-p-safe-mode-loads-no-plugin-skills.md:10: tools/evals/doc-vs-code/run.mjs …`.

- [ ] **Step 5: Reword the two notes.** In the first, `` `tools/installer/install.mjs` `applyAgentBrowser` `` becomes
      `` `applyAgentBrowser` in the installer's `install.mjs` (now `install.ts`) ``. In the second,
      `` `tools/evals/doc-vs-code/run.mjs` at commit 447f007b `` becomes `` `run.mjs` of the doc-vs-code eval at commit 447f007b ``. Rewrap both paragraphs at 120 characters.

- [ ] **Step 6: Write it down.** In `docs/components/ci.md`, replace the paragraph that starts "The repository checks
      (`check-repo.mjs`) cover" with the text below. In `docs/history.md`, delete the row "Fail when a document names a file
      that does not exist." Further down in `docs/components/ci.md`, in the text "removes `.github/workflows`, because", write `` `.github/workflows/` `` with its closing `/`: without it the rule doesn't read it.

  ```markdown
  The repository checks (`check-repo.mjs`) cover the files of other plugins that a flow names. The tests for decision
  numbers, the Claude Code version and the paths in the documents are in the Node suite, so the weekly sync does not run
  them: a sync that removes a file a page names still opens its pull request, which is red until the page is corrected.

  `scripts/doc-paths.mjs` fails when a path in backticks names no file that git tracks and that is on disk, so
  `git add` a new file first. It reads `docs/` without the run folders and review reports, our READMEs and the
  documents at the top of the repository. A path ends like a file, or starts at a top folder and closes with `/` or is
  a `LICENSE`: write a folder with its closing `/`. A short path passes when a file's path ends with it. Links,
  patterns, placeholders, paths inside a command and branch names that don't end like a file are not read. Name a file
  that is gone by its name alone, without a folder. A file that a build makes or another program owns goes into
  `MAY_BE_MISSING`, and an entry no document needs fails too.
  ```

- [ ] **Step 7: Run everything.** First `git add` the six files by name: `ci.md` now names the new script, which counts only
      once git tracks it. Then `node --test scripts/doc-paths.test.mjs`: all pass. Two checks by hand, in both of which the last
      test skips and the rest pass: `GIT_DIR=/nonexistent node --test scripts/doc-paths.test.mjs` (git fails) and
      `GIT_INDEX_FILE=/tmp/no-index node --test scripts/doc-paths.test.mjs` (git lists nothing). Then `treefmt` on the six files,
      `git add` them again, `npm run typecheck`, and `node scripts/test.mjs repo node`: both suites pass.

  Last, these four, each with its expected result:

  ```bash
  grep -c doc-paths scripts/check-repo.mjs .github/workflows/*.yml        # 0 for each file: the weekly sync doesn't run it (R7)
  grep -c 'Fail when a document names a file' docs/history.md             # 0
  grep -c 'removes `.github/workflows/`' docs/components/ci.md            # 1
  git status --short                                                     # the six files and this run's folder, nothing else
  ```

- [ ] **Step 8: Commit** the six files by name: `test: fail when a document names a file that does not exist`.
