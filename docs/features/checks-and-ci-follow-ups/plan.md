# Checks and CI follow-ups: plan

<!-- glance -->

```
Plan: Checks and CI follow-ups: plan · 7 tasks · ~555 lines · 41 files
 1  [1 The weekly sync shows a…]  [2 New pstack agents are r…]  [3 The mutation run stays …]
     [4 The theme check names e…]
 2  [5 Checks catch double dec… ←1,3,4]
 3  [6 The harness check opens… ←1,5]
 4  [7 The servers start from … ←2,6]

#  does                                                          files  adds                            size
1  A failed weekly sync shows a failed scan too, the sync inst…  7      nothing new                     ~45
2  The weekly pstack sync opens an issue for an upstream agent…  6      `SKIPPED_AGENTS` in `adapters…  ~95
3  A mutation run clears every provider and login variable of …  4      nothing new                     ~40
4  The theme file can't gain an unknown font or BPMN colour un…  3      nothing new                     ~25
5  Two decision records with one number, a flow that names a m…  11     `checkSkillPaths` in `scripts…  ~105
6  The weekly check of Codex, opencode and Antigravity reads a…  4      nothing new                     ~125
7  Every week a Windows machine of GitHub installs the release…  6      `scripts/check-plugin-servers…  ~120
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                                        | what                                                                                                                             | req    |
| --------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------ |
| entry point     | `.github/workflows/sync.yml:77`                              | the skill scan, skipped today after a failed repository check                                                                    | R1     |
| entry point     | `.github/workflows/sync.yml:72`                              | installs the newest Claude Code while the job holds a write token                                                                | R6     |
| entry point     | `.github/workflows/harnesses.yml:45`                         | the weekly harness check; gets a browser, and a Windows job beside it                                                            | R3, R4 |
| entry point     | `.github/workflows/crates-build.yml:101`                     | the Rust cache, restored by release builds too                                                                                   | R5     |
| entry point     | `.github/workflows/test.yml:45`                              | npm's cache, restored only under the exact lockfile hash                                                                         | R10    |
| entry point     | `package.json:10`                                            | `mutate:node`, which clears the variables that could start a billed session                                                      | R12    |
| module touched  | `tools/upstream-sync/src/adapters/pstack.ts:211`             | lists upstream's skills, not its agents                                                                                          | R2     |
| module touched  | `tools/upstream-sync/src/github.ts:17`                       | the text of an issue about something new upstream                                                                                | R2     |
| module touched  | `scripts/check-harnesses.mjs:213`                            | the test page, which needs no browser today                                                                                      | R3     |
| module touched  | `scripts/check-harnesses.mjs:19`                             | the flow that is compared whole, fixed to /fix                                                                                   | R13    |
| module touched  | `scripts/repo-facts.test.mjs:9`                              | the file for facts about the repository; gets the decision numbers and the test that both workflows name one Claude Code version | R6, R7 |
| module touched  | `.gitattributes:1`                                           | the line endings git keeps                                                                                                       | R8     |
| module touched  | `scripts/flows-uses.mjs:157`                                 | checks the paths a conductor names, only inside the packs                                                                        | R9     |
| call site       | `scripts/check-repo.mjs:112`                                 | runs the checks of `flows-uses.mjs`                                                                                              | R9     |
| call site       | `scripts/check-repo.mjs:135`                                 | reports all theme mistakes as one line                                                                                           | R11    |
| module touched  | `scripts/theme-copies.mjs:30`                                | reads the theme; accepts unknown fonts and BPMN colours                                                                          | R11    |
| module touched  | `tools/upstream-sync/src/system/context.ts:9`                | drops every `GIT_*` variable, the mutation run's guard too                                                                       | R12    |
| module touched  | `scripts/test.mjs:130`                                       | `cwd` and `env` per command, which no command sets                                                                               | R14    |
| must not change | `.github/workflows/test.yml:22`                              | the names of the required jobs                                                                                                   | R10    |
| must not change | `.github/workflows/release.yml:47`                           | how a release calls the build                                                                                                    | R5     |
| must not change | `plugins/shared/diagrams/scripts/theme.mjs:1`                | the generated theme copies stay byte for byte the same                                                                           | R11    |
| must not change | `tools/ado-mcp/tests/fixtures/log.txt:1`                     | keeps its Windows line endings, which a test needs                                                                               | R8     |
| must not change | `tools/harness-compiler/src/targets/codex-antigravity.ts:39` | the variables Codex passes on; the check only watches them                                                                       | R3     |

### Flow

```flow
week    @1,1  Every week                                 {stage 1}
sync    @2,1  Weekly sync | newest upstream              {key, stage 1}
checks  @3,1  Repository checks                          {stage 1}
scan    @4,1  Security scan | also after a failure       {stage 1}
issue   @4,2  Issue on GitHub | new skill or agent       {stage 1}
harn    @2,3  Harness check                              {key, stage 2}
page    @3,3  Page that needs a browser                  {new, stage 2}
win     @3,4  Windows job | release packages             {new, stage 3}
list    @4,4  Do the servers start?                      {new, stage 3}
week -> sync: Mondays          {stage 1}
sync -> checks                 {hot, stage 1}
checks -> scan                 {new, stage 1}
sync -> issue                  {stage 1}
week -> harn: Tuesdays         {stage 2}
harn -> page: fetch            {new, hot, stage 2}
harn -> win: beside it         {new, stage 3}
win -> list                    {new, stage 3}
stage 1: The weekly sync shows a failed check and a failed scan in one run, and reports new agents too.
stage 2: Each harness opens a page that only a browser can read.
stage 3: A Windows machine of GitHub starts each server from its plugin.
```

### Files

```files
~ .github/workflows/sync.yml  the scan also runs after a failed check; how Claude Code is installed
~ .github/workflows/harnesses.yml  a browser for the harness check, and the Windows job
~ .github/workflows/crates-build.yml  no Rust cache when a release tag is built
~ .github/workflows/test.yml  an older npm cache is used when the lockfile changed
~ .gitattributes  example files keep Unix line endings
~ package.json  the mutation run clears every provider and credential variable
~ scripts/check-harnesses.mjs  a page that needs a browser, and the longest flow
    ~ runIn  passes the browser and the screen on
    ~ check  puts agent-browser beside web-mcp
    ~ cleanUp  ends the browser, too
~ scripts/place-binaries.mjs  lends its checked download
    ~ downloaded  exported
+ scripts/check-plugin-servers.mjs  installs the plugins in an empty Claude Code setup and reads which servers start
~ scripts/check-repo.mjs  runs the new path check and reports one line per theme mistake
~ scripts/flows-uses.mjs  a file of another plugin's skill that a conductor names must exist
    + checkSkillPaths  the check
~ scripts/flows-uses.test.mjs  its tests
~ scripts/repo-facts.test.mjs  two decision records never share a number, and test.yml and sync.yml name one Claude Code version
~ scripts/test.mjs  the unused cwd and env go
    ~ main  runs each command in the root
~ scripts/theme-copies.mjs  refuses unknown fonts and BPMN colours
    ~ readTheme  names each unknown key
    - js  now objectLiteral
    + objectLiteral  the old js
~ scripts/theme-copies.test.mjs  tests for the unknown keys
~ tools/upstream-sync/src/adapters/pstack.ts  lists upstream's agents too
    + SKIPPED_AGENTS  the two known agents
    ~ run  reports an agent in neither list
~ tools/upstream-sync/src/sources.ts  the issue text for an agent
    ~ sources  pstack's policy
~ tools/upstream-sync/src/types.ts  what the policy may say
    ~ NewSkillPolicy  wording for an agent
~ tools/upstream-sync/src/github.ts  uses that wording
    ~ newSkillIssue  skill or agent
~ tools/upstream-sync/src/application.test.mjs  tests for a new agent
~ tools/upstream-sync/src/system/context.ts  keeps the mutation run's guard, drops the unused import
    ~ cleanEnv  lets GIT_CEILING_DIRECTORIES through
~ tools/upstream-sync/src/text.test.mjs  keeps the guard, too
~ AGENTS.md  the decision numbers are checked now; pins to raise by hand; git's search limit may stay; the new script
~ REVIEW.md  the rule on decision numbers goes, git's search limit may stay
~ docs/components/ci.md  the changed workflows and checks
~ docs/components/packs.md  new agents are reported
~ docs/components/diagrams.md  the renamed file is noticed now
~ docs/components/mutation-testing.md  the cleared variables, the guard and the full package name
~ docs/adr/0018-plugins-carry-their-binaries.md  what the Windows job showed
~ docs/solutions/pack-sync-fails-after-upstream-adds-scripts.md  the scan is no longer hidden
~ docs/solutions/windows-ci-test-fails-on-crlf-fixtures.md  the example files are listed now
~ docs/history.md  the ideas that are done leave the list
.github/workflows/harnesses.yml uses scripts/check-harnesses.mjs
.github/workflows/harnesses.yml uses scripts/check-plugin-servers.mjs
scripts/check-harnesses.mjs uses scripts/place-binaries.mjs
scripts/check-repo.mjs uses scripts/flows-uses.mjs
scripts/check-repo.mjs uses scripts/theme-copies.mjs
```

### Seams

- Whether there is a browser: resolved in `scripts/check-harnesses.mjs` before a harness starts; never seen by the entries
  of the harnesses, the package or web-mcp.
- Whether something new upstream is a skill or an agent: resolved in pstack's adapter and its policy in `sources.ts`; never
  seen by the other adapters, `application.ts` or `cli.ts`.
- Whether a build is a release: resolved in `crates-build.yml` by its `ref` input, as today; never seen by the scripts.
- Which variables a mutation run may see: resolved in `package.json`'s `mutate:node`; never seen by the tests or the
  sources, except that upstream-sync lets git's search limit through.

### Decisions

- **D1** How does the harness check try the browser? → Its test page is written by a script, so `fetch` needs the browser. By the user, 2026-12-31.
- **D2** Does the Windows check stay? → Yes, every week, beside the harness check in `harnesses.yml`. By the user, 2026-12-31.
- **D3** How does the weekly sync install Claude Code? → The version `test.yml` names, and `cache-mode: none`. By the user, 2026-12-31.
- **D4** Are the other 16 items done as listed? → Yes, with the calls D5 to D8. By the user, 2026-12-31.
- **D5** How is a new pstack agent reported? → With an issue of its own wording; `poteto-agent` and `comment-sicko` are known. They get a list of their own, because the skill list also drives the search for skipped names in the vendored text.
- **D6** What does the Node mutation run clear? → Every variable whose name starts with `ANTHROPIC_` or `CLAUDE_CODE_`, by prefix, not by a list.
- **D7** Which flow does the harness check compare? → The longest one built, picked when it runs.
- **D8** How do release builds skip the cache? → A condition on the cache step. `cache-mode: none` on the caller would be stronger, but a mistake there stops a release from starting, and it can't be tried without one. My call.
- **D9** Which Claude Code does the Windows job use? → The newest, since its point is to notice a change there. It only reads the repository and has no cache access, as `harnesses.yml` already says. My call.
- **D10** Which packages does the Windows job try? → The `release` branch's, the only ones that carry binaries. So it checks the last release, not the branch it runs on. My call.
- **D11** Where does the harness check get agent-browser from? → The pinned, checked download that a release uses, kept in the check's cache folder. Its checksum is checked before each use, and older copies are deleted when a new one is stored. The browser is the one `WEB_MCP_CHROME` names; in the weekly run that is GitHub's Chrome with a virtual screen. By the user, 2026-12-31.
- **D12** What may leave the machine in the harness check? → With a browser, GitHub is open: to the check, which downloads agent-browser, to web-mcp, whose browser needs its cookie extension from there, and to Codex, opencode and Antigravity themselves. Their other traffic still ends at the fake model. By the user, 2026-12-31.
- **D13** Where is a double decision number checked? → In `scripts/repo-facts.test.mjs`, which runs on every pull request and on main. My call.
- **D14** Which example files keep Unix endings? → Every `fixtures` folder and `pages/tests/syntax.json`, with `log.txt` left alone. My call.
- **D15** When are R3, R4 and R1 proven? → R3 on this machine, opencode too (2.3.0, through Nix). A run of `harnesses.yml` on the pushed branch, started by hand before the merge, proves R4 and tries the newest opencode. R1 and R6 show in the next weekly sync. By the user, 2026-12-31.
- **D16** What happens when opencode 2.3.0 fails here because of its age? → It is noted, not repaired; GitHub's run decides. By the user, 2026-12-31.
- **D17** Is there a check that both workflows name the same Claude Code version? → Yes, a test, beyond the 19 items. By the user, 2026-12-31.

## Global Constraints

- Spec: [spec.md](spec.md). Work on the branch `checks-and-ci-follow-ups`; never push, never open a pull request.
- Whether there is a browser: resolved in `scripts/check-harnesses.mjs` before a harness starts; never seen by the entries of the harnesses, the package or web-mcp.
- Whether something new upstream is a skill or an agent: resolved in pstack's adapter and its policy in `sources.ts`; never seen by the other adapters, `application.ts` or `cli.ts`.
- Whether a build is a release: resolved in `crates-build.yml` by its `ref` input, as today; never seen by the scripts.
- Which variables a mutation run may see: resolved in `package.json`'s `mutate:node`; never seen by the tests or the sources, except that upstream-sync lets git's search limit through.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- No stack skill matches: no task changes Rust, C# or SQL.
- Run commands from the repository root inside `nix develop` (Node 26). Run `npm run build:harnesses` before a single test, and only one build or `npm test` at a time.
- Never rename a job in `.github/workflows/`: some names are required checks.
- Format only the files you changed: `treefmt <files>`, by name.
- A commit message is one sentence with no co-author line. Stage files by name. This machine has no git identity: pass `-c user.name=… -c user.email=…` copied from the user's own last commit.
- Docs are in plain, short sentences like the text around them.
- Other sessions run `npm run check:harnesses` on this machine too: among running processes and in `~/.cache/check-harnesses/`, end and delete only what belongs to a home your own run made, apart from what Task 6 names.
- A throwaway clone holds only commits: make it after the task's commit, or copy the changed files in, and link `node_modules`. Otherwise it tries the old code.

## Test seams

- `sync` with pstack's source (`tools/upstream-sync/src/application.ts`, fixture repositories) and `newSkillIssue` (`src/github.ts`): catch an agent that isn't reported or gets a skill's text. Miss a change of upstream's folder layout.
- `execute` (`src/system/context.ts`): catches a lost search limit or a `GIT_DIR` that gets through. Misses git called some other way.
- `readTheme` and `expectedCopies` (`scripts/theme-copies.mjs`): catch an unknown key and a changed copy. Miss how `check-repo.mjs` prints it, which is tried by hand.
- `checkSkillPaths` (`scripts/flows-uses.mjs`): catches a named file that is gone. Misses a mention in another form.
- The repository's own files (`scripts/repo-facts.test.mjs`): catch two records with one number and two different Claude Code versions. Miss a number taken on another open branch, and a version both workflows name but nobody raised.
- `node scripts/test.mjs --list` and a run of a suite: catch a broken runner.
- `npm run check:harnesses` and `node scripts/check-plugin-servers.mjs`, run for real: catch a browser or server that doesn't start here. Miss Windows and the newest opencode, which only GitHub's run shows.
- The workflow files have no test: their next run shows a mistake.

## Review Focus

- A browser that outlives the check: nothing under the throwaway home may still run, also after Ctrl-C (Task 6).
- Two harness checks at the same time, both downloading agent-browser: neither gets a half-written file (Task 6).
- `mutate:node` started with none of the variables set, as in a plain shell: it starts all the same (Task 3).
- `claude mcp list` exits 0 and lists nothing at all, or a server "! Connected · tools fetch failed": the Windows job fails and names it (Task 7).
- An upstream without an agents folder: the pstack sync goes on without an error (Task 2).

## Tasks

### Task 1: The weekly sync shows a failed scan too, and releases use no shared cache

**Does:** A failed weekly sync shows a failed scan too, the sync installs a chosen Claude Code, releases are built without the shared cache, and npm reuses an older cache.
**Delivers:** R1, R5, R6, R10
**Depends on:** none
**Adds:** nothing new
**Size:** ~45

**Files:**

- Modify: `.github/workflows/sync.yml`
- Modify: `.github/workflows/crates-build.yml`
- Modify: `.github/workflows/test.yml`
- Modify: `.github/workflows/harnesses.yml`
- Modify: `docs/components/ci.md`
- Modify: `docs/solutions/pack-sync-fails-after-upstream-adds-scripts.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: `sync.yml`.** The scan's condition becomes `if: ${{ !cancelled() && steps.run.outputs.scan == 'true' }}`, with a comment: it also runs after failed checks, so one run shows both. After `permissions:` add `cache-mode: none` with a one-line comment (the job uses no cache and must not reach the ones that builds and tests on main restore). The comment at the top and the step `Issues for new upstream skills` say "skills and agents". The install line gets the version `test.yml` names: `npm install -g @anthropic-ai/claude-code@2.1.334`. The other steps keep their conditions.
- [ ] **Step 2: `crates-build.yml`.** The rust-cache step gets `if: inputs.ref == ''`; `save-if` becomes `${{ github.ref == 'refs/heads/main' }}`; its comment says that only a build of main's own commit saves and that a release uses no cache, so nothing another run wrote gets into a released program. The comment above `cache-mode` in `harnesses.yml` says "the caches the release builds restore": it now names the builds and tests on main.
- [ ] **Step 3: `test.yml`.** The restore step gets `restore-keys: npm-${{ runner.os }}-`. The save step stays: `cache-hit` isn't `true` after a partial restore, so main still saves under the new key.
- [ ] **Step 4: Check the files.** `nix shell nixpkgs#actionlint -c actionlint .github/workflows/{sync,crates-build,test,harnesses}.yml`. Expected: no message that the files on main do not give too; an "unexpected key cache-mode" is the linter's age, as for `harnesses.yml` today.
- [ ] **Step 5: Docs.** `ci.md`: the npm cache falls back to the newest older one, which grows slowly because npm never drops a package from it (a new key prefix empties it); a release restores no Rust cache and builds from cold; the paragraph on sync pull requests says that the scan also runs after failed checks, that the scan reads the packages the Sync step built, and that a build that fails there fails that step, so the scan stays skipped; that `sync.yml` has no cache access and names a Claude Code version. The solutions page: its **Cause** says "then" where the hidden second failure is described, and **Spot it next time** no longer asks for a scan by hand because CI hides it; the advice on filtering stays. `AGENTS.md`, "Dependency updates": the Claude Code version is in `test.yml` and `sync.yml`.
- [ ] **Step 6: Commit** `ci: show a failed scan beside failed checks, pin Claude Code in the sync and build releases without a cache`

### Task 2: New pstack agents are reported

**Does:** The weekly pstack sync opens an issue for an upstream agent nobody has decided about yet.
**Delivers:** R2
**Depends on:** none
**Adds:** `SKIPPED_AGENTS` in `adapters/pstack.ts`, the optional field `agent` of `NewSkillPolicy`
**Size:** ~95

**Files:**

- Modify: `tools/upstream-sync/src/adapters/pstack.ts`
- Modify: `tools/upstream-sync/src/sources.ts`
- Modify: `tools/upstream-sync/src/types.ts`
- Modify: `tools/upstream-sync/src/github.ts`
- Modify: `docs/components/packs.md`
- Test: `tools/upstream-sync/src/application.test.mjs`

**Interfaces:**

- Produces: an agent travels through `reportNew` as the name `agents/<name>`. `NewSkillPolicy.agent?: { title: (name: string) => string; lead: (agent: string) => string; source: (agent: string) => string; decide: string }`, where `decide` is the text below "Decide in".

- [ ] **Step 1: Write the failing tests** in `application.test.mjs`.
  - `a new pstack agent is reported, a known one is not`: the pstack fixture of the test above it, with `pstack/agents/poteto-agent.md`, `pstack/agents/comment-sicko.md` and `pstack/agents/new-agent.md` (frontmatter `description: d`). `result.newSkills` equals `[{ name: 'agents/new-agent', description: 'd' }]`, and nothing under `agents/` is copied. Pull the fixture's setup out of the existing test only if both use it.
  - The existing pstack case has an agent and expects `newSkills` `[]`: it stays as it is. The mattpocock case has no `agents` folder at its root.
  - `a pstack without an agents folder syncs`: the same fixture without `pstack/agents/`; the run goes through and `newSkills` is `[]`.
  - `an issue about an agent says so`: `newSkillIssue(source(ROOT, 'pstack-picks').newSkills, 'agents/new-agent', 'd')` has the title `New upstream agent in cursor/plugins pstack: new-agent`; its body matches `/tree\/main\/pstack\/agents\/new-agent\.md/`, `/SKIPPED_AGENTS/` and not `/skill count/`. The issue for a skill named `x` keeps the title `New upstream skill in cursor/plugins pstack: x`.
- [ ] **Step 2: Run them.** `node --test tools/upstream-sync/src/application.test.mjs`. Expected: the first two fail; the one without an agents folder passes already and guards Step 3.
- [ ] **Step 3: Implement.** In `run`, list files with `git('-C', up, 'ls-tree', '--name-only', 'HEAD', 'pstack/agents/')`, keep `.md`, drop the names in `SKIPPED_AGENTS = ['comment-sicko', 'poteto-agent']`, add each new file to the sparse checkout and report it with `description(<file>)`. A folder that doesn't exist gives an empty list. `SKIPPED_AGENTS` stays apart from `SKIPPED`, which also drives the search for skipped names in the vendored text; its comment says so. `newSkillIssue` uses `spec.agent` when the name starts with `agents/` and the policy has it. pstack's `decide` says: skip it by adding it to `SKIPPED_AGENTS`; to include it, the adapter first has to learn to copy agents.
- [ ] **Step 4: Run them again.** Expected: pass. Then `npm run typecheck`.
- [ ] **Step 5: Against the real upstream,** in a throwaway clone of this checkout under the scratch folder: `npm run sync -- preview pstack-picks`. Expected: no `new upstream skill: agents/…` line (the log line keeps its wording for agents too). Then take `comment-sicko` out of the clone's `SKIPPED_AGENTS` and run it again: its line appears, which shows that the clone runs the new code. A failure for another reason (upstream changed its text) is noted in flow.md and not repaired here.
- [ ] **Step 6: Docs.** `packs.md`, in the paragraph on pstack: new agents are reported too, `SKIPPED_AGENTS` holds the known ones.
- [ ] **Step 7: Commit** `feat: report new pstack agents in the weekly sync`

### Task 3: The mutation run stays away from paid accounts and the real repository

**Does:** A mutation run clears every provider and login variable of Claude Code, and upstream-sync's git calls keep the limit that holds them inside the copy.
**Delivers:** R12, R14
**Depends on:** none
**Adds:** nothing new
**Size:** ~40

**Files:**

- Modify: `package.json`
- Modify: `tools/upstream-sync/src/system/context.ts`
- Modify: `docs/components/mutation-testing.md`
- Test: `tools/upstream-sync/src/text.test.mjs`

- [ ] **Step 1: Write the failing test** in `text.test.mjs`: `git keeps the search limit and loses the caller's repository`. In a temporary folder with a git repository `outer` and a folder `outer/inner`, set `process.env.GIT_CEILING_DIRECTORIES` to `outer` and `process.env.GIT_DIR` to `outer/.git`, and restore both afterwards. `execute('git', ['rev-parse', '--git-dir'], inner)` throws, with `LC_ALL` set to `C` for the call (restored afterwards), so that `/not a git repository/` matches in every language. Take the temporary folder's path from `realpathSync.native`, or a short Windows name may not match. The test's own `git init` of `outer` runs before those two are set and with every `GIT_*` variable of the caller dropped: under the commit hook, `GIT_DIR` would point it at this repository. The test `sparseClone checks out a commit` deletes every `GIT_*` variable but this one from now on.
- [ ] **Step 2: Run it.** `node --test tools/upstream-sync/src/text.test.mjs`. Expected: the new test fails, because git finds `outer`.
- [ ] **Step 3: Implement.** `cleanEnv` keeps `GIT_CEILING_DIRECTORIES`; its comment says why. Remove the unused import `existsSync` from `context.ts`.
- [ ] **Step 4: `package.json`.** In `mutate:node`, `unset ANTHROPIC_API_KEY … CLAUDE_CODE_USE_VERTEX` becomes `unset $(env | grep -oE '^(ANTHROPIC|CLAUDE_CODE)_[A-Za-z0-9_]+')`. `CLAUDE_CONFIG_DIR` has another prefix and stays.
- [ ] **Step 5: Try the command.** With `CLAUDE_CODE_USE_FOUNDRY=1 ANTHROPIC_FOUNDRY_API_KEY=x` set, run the script's text with `env` in place of `stryker run`: neither variable is printed, `CLAUDE_CONFIG_DIR` and `GIT_CEILING_DIRECTORIES` are. Run it once more under `env -i PATH="$PATH"`: it still reaches `env`. Then the quick mutation run that uses the limit, `npm run mutate:node -- --mutate tools/upstream-sync/src/text.ts` (about 2 min): it finishes.
- [ ] **Step 6: Docs.** `mutation-testing.md`: `@stryker-mutator/tap-runner` in full; the script clears every variable that starts with `ANTHROPIC_` or `CLAUDE_CODE_`; upstream-sync lets `GIT_CEILING_DIRECTORIES` through for this reason.
- [ ] **Step 7: Run the tests again and commit** `fix: keep mutation runs away from every paid provider and the real repository`

### Task 4: The theme check names every mistake

**Does:** The theme file can't gain an unknown font or BPMN colour unnoticed, and each mistake is one line with the file's name.
**Delivers:** R11, R14
**Depends on:** none
**Adds:** nothing new
**Size:** ~25

**Files:**

- Modify: `scripts/theme-copies.mjs`
- Modify: `scripts/check-repo.mjs`
- Test: `scripts/theme-copies.test.mjs`

- [ ] **Step 1: Write the failing cases** in `bad theme files are refused`: `t.fonts.serif = 'x'` → `/fonts: unknown font serif/`; `t.bpmnColours.pink = { fill: '#ffffff', stroke: '#000000' }` → `/bpmnColours: unknown colour pink/`.
- [ ] **Step 2: Run them.** `node --test scripts/theme-copies.test.mjs`. Expected: that test fails.
- [ ] **Step 3: Implement** in `readTheme`, in the form of the check for unknown roles. Rename `js` to `objectLiteral`.
- [ ] **Step 4: One line per mistake.** In `check-repo.mjs`, the theme's `catch` pushes one problem per line of `error.message`, each starting `tools/theme/theme.json: `. A `SyntaxError` stays one problem, because its message can quote several lines of the file.
- [ ] **Step 5: Check.** The tests pass. `node scripts/theme-copies.mjs`, then `git status --short` lists none of the copies. In a throwaway clone with two mistakes in the theme, `node scripts/check-repo.mjs` prints two lines that start `✗ tools/theme/theme.json: `; with broken JSON (`{"a": x}` over three lines), it prints one problem.
- [ ] **Step 6: Commit** `fix: refuse unknown fonts and BPMN colours in the theme and name the file on every mistake`

### Task 5: Checks catch double decision numbers, missing skill files and different Claude Code versions

**Does:** Two decision records with one number, a flow that names a missing file of another plugin, or two workflows with different Claude Code versions fail a check; test example files keep Unix line endings; the test runner loses two unused settings.
**Delivers:** R6, R7, R8, R9, R14
**Depends on:** Task 1, Task 3, Task 4
**Adds:** `checkSkillPaths` in `scripts/flows-uses.mjs`
**Size:** ~105

**Files:**

- Modify: `scripts/repo-facts.test.mjs`
- Modify: `scripts/flows-uses.mjs`
- Modify: `scripts/check-repo.mjs`
- Modify: `scripts/test.mjs`
- Modify: `.gitattributes`
- Modify: `AGENTS.md`
- Modify: `REVIEW.md`
- Modify: `docs/components/diagrams.md`
- Modify: `docs/components/ci.md`
- Modify: `docs/solutions/windows-ci-test-fails-on-crlf-fixtures.md`
- Test: `scripts/flows-uses.test.mjs`

**Interfaces:**

- Produces: `checkSkillPaths(root: string): string[]`, called in `check-repo.mjs` beside `checkPackPaths`.

- [ ] **Step 1: The decision numbers.** In `repo-facts.test.mjs`, `no two decision records share a number`: group the file names of `docs/adr/` by the digits before the first `-`; the groups with more than one file equal `[]`, so a failure shows both names. See it fail once with a copy of a record under the same number, then delete the copy. Beside it, `test.yml and sync.yml install the same Claude Code`: the version after `@anthropic-ai/claude-code@` is found in both files and is the same.
- [ ] **Step 2: Write the failing test** for `checkSkillPaths` with the file's `repo` helper: a conductor that says `` `references/form.md` of `picks:how` `` gives no problem when `plugins/picks/skills/how/references/form.md` exists; without it, one problem: `plugins/flows/skills/fix/SKILL.md:<line>: picks:how has no references/form.md`. A mention broken across two lines counts too.
- [ ] **Step 3: Implement** it over `conductorDocs`, with the pattern ``/`([\w./-]+\.\w+)`\s+of\s+`([\w-]+):([\w-]+)`/g`` on the whole text and the plugin's `source` from `plugins/catalog.json`; a plugin that isn't in the catalog gives the same problem. Call it in `check-repo.mjs`. `node scripts/check-repo.mjs` passes; with `gate-page.md` renamed in a throwaway clone it names `design-feature/SKILL.md:64`.
- [ ] **Step 4: `.gitattributes`.** Add, in this order, with a comment above the last one that a test needs its Windows endings:

```text
**/fixtures/** text=auto eol=lf
plugins/shared/diagrams/skills/pages/tests/syntax.json text eol=lf
tools/ado-mcp/tests/fixtures/log.txt -text
```

- [ ] **Step 5: Run the tests and check the line endings.** `node --test scripts/repo-facts.test.mjs scripts/flows-uses.test.mjs` passes; the version test needs Task 1, whose change gives `sync.yml` its version. `git add --renormalize .` changes no other file. After the commit, a clone made with `git -c core.autocrlf=true clone` shows no `w/crlf` for a fixture in `git ls-files --eol`, except `log.txt`.
- [ ] **Step 6: `test.mjs`.** Remove `cwd` and `env`: the comment, the ` (in …)` of `--list`, and `c.cwd ?? ''` and `c.env ??` in `run`, which passes `{ cwd: root, env: process.env, stdio: 'inherit' }`. `node --test scripts/test.test.mjs` passes and `node scripts/test.mjs --list` prints what it printed before.
- [ ] **Step 7: Docs.** `AGENTS.md`: drop "no check notices a number used twice" and say that a check fails on it; the trap on `GIT_*` gets one exception, `GIT_CEILING_DIRECTORIES`, which names no repository. `REVIEW.md`: delete the line on ADR numbers, since a check enforces it now; the line on `GIT_*` gets the same one exception. `diagrams.md`: drop "and no check notices when it is renamed". `ci.md`: the repository checks (`check-repo.mjs`) cover the files of other plugins that a flow names; the tests for decision numbers and the Claude Code version are in the Node suite, so the weekly sync does not run them. The solutions page: example files are listed in `.gitattributes`, so a new fixtures folder is covered.
- [ ] **Step 8: Commit** `test: catch double decision numbers and missing skill files, and keep example files in Unix line endings`

### Task 6: The harness check opens a page in the browser

**Does:** The weekly check of Codex, opencode and Antigravity reads a page that only a browser can read, and compares the longest flow.
**Delivers:** R3, R13
**Depends on:** Task 1, Task 5
**Adds:** nothing new
**Size:** ~125

**Files:**

- Modify: `scripts/check-harnesses.mjs`
- Modify: `scripts/place-binaries.mjs`
- Modify: `.github/workflows/harnesses.yml`
- Modify: `docs/components/ci.md`

**Interfaces:**

- Consumes: `resolveTool(name, platform, arch)` from `tools/installer/core/tools.ts`, with exactly three arguments: pull request 305, merged on main, dropped the fourth, `version`.
- Produces: `downloaded(name, asset, download = fetchBytes)` is exported from `scripts/place-binaries.mjs`.

- [ ] **Step 1: The page.** With a browser (`WEB_MCP_CHROME` is set and `resolveTool` knows an agent-browser for this machine), `/page` answers `<h1>Page</h1><p id=p></p>` and a script that writes `PAGE` into `p`, put together from two strings so that the text is not in the source. Without one it answers as today. This was measured: `fetch` then goes through the browser.
- [ ] **Step 2: The browser for a harness.** Before the first harness, read the pinned agent-browser once from `~/.cache/check-harnesses/agent-browser-<first 8 digits of its sha256>`. When it isn't there or its sha256 isn't the pinned one, download it with `downloaded`, write it beside under a name that starts with `.` and holds the process id, rename it, and delete the other files named `agent-browser-<8 hex digits>`. A download that fails is a failed check with its reason, not a crash. The bytes stay in memory for the run: `check` writes them, executable, beside `web-mcp` for each harness, so a parallel run with another pin can't take them away. `runIn` passes on `WEB_MCP_CHROME`, `DISPLAY`, `WAYLAND_DISPLAY`, `XAUTHORITY` and `XDG_RUNTIME_DIR` where they are set, and adds `github.com,githubusercontent.com` to `NO_PROXY`, since web-mcp downloads its cookie extension there on first use. All of this only with a browser. The comment there, "Nothing goes out", then says what does (D12).
- [ ] **Step 3: The reports.** "a fetched page is saved in the …" now looks for the heading `Page` and the stray folders. A new line, `the page opens in web-mcp's browser`, fails when the saved page lacks `PAGE`, with web-mcp's own reason (the text after `browser fallback failed: `) when a request holds one. Without a browser: `  note  the browser is not tried: set WEB_MCP_CHROME`, and under `--strict` a failure.
- [ ] **Step 4: Clean up.** agent-browser and the browser run in process groups of their own and outlive the harness. `cleanUp` ends every process whose command line holds the throwaway home (`spawnSync('pkill', ['-KILL', '-f', home])`, without a shell, whose own command line would match; its status is ignored, since 1 only means that nothing ran) before it deletes the home. Both only when a home exists: `cleanUp` is also the exit handler, and after a failed download there is none yet.
- [ ] **Step 5: The longest flow.** `FLOW` is the conductor of flows whose built `.agents/plugins/flows/skills/<name>/SKILL.md` is the longest; the comment says so.
- [ ] **Step 6: Try it.** `Xvfb :<free number>` in the background when the machine has no screen, then `nix develop -c nix shell nixpkgs#opencode -c npm run check:harnesses`. Expected: Codex, opencode and Antigravity all `ok`, the new line among them, and `the design-feature flow starts by name`. Run it again for `codex` and stop it with Ctrl-C while the browser is open. After each run: no process has `HOME=<the run's home>` in `/proc/<pid>/environ`, `~/.cache/check-harnesses/` holds nothing of the run but agent-browser, and `$XDG_RUNTIME_DIR/agent-browser` lists what it listed before (agent-browser keeps session files there, shared with live sessions: compare the two lists, delete by hand only what this run added, and name it in flow.md). Watch the run by process id or `HOME`, never with a command that holds the home's path: the `pkill` would end that command too.
      Then three short runs for `codex`: without `WEB_MCP_CHROME`, the note is printed and the check passes, and with `--strict` it fails; with one byte of the stored agent-browser changed, it is replaced and the check passes; with the stored copy moved away and GitHub unreachable for the download (`HTTPS_PROXY=http://127.0.0.1:9 NODE_USE_ENV_PROXY=1`), one `FAIL` line with the reason and no crash. Put the copy back. End this Xvfb by its process id.
- [ ] **Step 7: Prove that it catches the old package.** Take the list that is spread into `env_vars` (`PASSED_VARS` on main; it holds the proxy variables too, so take out only the browser's) out of `tools/harness-compiler/src/targets/codex-antigravity.ts` and run the check for `codex`, on a PATH without `helium` and `chromium`, which web-mcp would take instead: `FAIL  the page opens in web-mcp's browser: no browser for search: …`. Put it back and build again; `git diff` shows nothing of it. Keep both outputs for flow.md.
- [ ] **Step 8: `harnesses.yml`.** The Check step runs `xvfb-run --auto-servernum npm run check:harnesses -- --strict` with `WEB_MCP_CHROME: /usr/bin/google-chrome`. The runner image has both.
- [ ] **Step 9: Docs.** `ci.md`, the paragraph on `harnesses.yml`: the page that needs a browser, `WEB_MCP_CHROME`, what is let through to GitHub, and that the longest flow is compared. Also for a local run with `WEB_MCP_CHROME`: it needs GitHub (the cookie extension once per harness, agent-browser once per pin) and leaves agent-browser's session files in `$XDG_RUNTIME_DIR/agent-browser`. Here and in the comment of Step 2: the proxy holds back only programs that get its variables and honour them.
- [ ] **Step 10: Commit** `test: open a page in web-mcp's browser in every harness`

### Task 7: The servers start from their plugins on Windows

**Does:** Every week a Windows machine of GitHub installs the released plugins in the newest Claude Code and fails when one of our servers doesn't start.
**Delivers:** R4
**Depends on:** Task 2, Task 6
**Adds:** `scripts/check-plugin-servers.mjs`, the job `plugin-servers` in `harnesses.yml`
**Size:** ~120

**Files:**

- Create: `scripts/check-plugin-servers.mjs`
- Modify: `.github/workflows/harnesses.yml`
- Modify: `docs/components/ci.md`
- Modify: `docs/adr/0018-plugins-carry-their-binaries.md`
- Modify: `docs/history.md`
- Modify: `AGENTS.md`

- [ ] **Step 1: The script,** `node scripts/check-plugin-servers.mjs <folder>`, where the folder holds a `.claude-plugin/marketplace.json` with binaries (a checkout of the `release` branch). It:
  1. finds our servers: each plugin of the marketplace whose `.mcp.json` has servers with a `command`; the name Claude Code shows is `plugin:<plugin>:<server>`. None found is an error;
  2. makes a temporary folder with an empty config folder and an empty project folder, and runs `claude` there with `CLAUDE_CONFIG_DIR` set, through `which` and `startSync` of `tools/installer/system/proc.ts`, which start the `.cmd` on Windows. It deletes the folder at the end;
  3. runs `plugin marketplace add <folder>` and `plugin install <plugin>@<marketplace>` for each, mcp-azure with `--config ado_org_url=https://localhost/x --config ado_pat=x`;
  4. sets `projects[<project folder>].hasTrustDialogAccepted` to `true` in the config folder's `.claude.json`, under the project folder's path from `realpathSync.native`, as it is and with `/` for `\`; `claude` starts in that same path;
  5. runs `mcp list`, prints it, and sets `process.exitCode = 1` with one line per server that didn't start. A server started when its line, without a `\r`, ends in `-`, a mark and ` Connected` with nothing after it: the mark differs between terminals, and `! Connected · tools fetch failed` is no start. A line with `Not checked` gives the reason "Claude Code did not trust the check's folder", still with exit 1. The exit code of `mcp list` says nothing: it is 0 either way.
     Each `claude` call has a `timeout` and `killSignal: 'SIGKILL'`: 60 s, and 120 s for `mcp list`, which gives each server 30 s. A call that ran out of time gets a message that says so. The temporary folder is deleted in a `finally`, which `process.exit` would skip; a deletion that fails (on Windows a killed `claude` may still hold the folder) is only a note and hides no other message. `proc.ts` loads `ui.ts`, whose SIGTERM and SIGHUP handlers wait until the blocking calls end; keep them, unlike `test.mjs`, so that the `finally` always runs, and say so in a comment.
- [ ] **Step 2: Try it on Linux.** `git archive origin/release .claude-plugin | tar -x -C <temporary folder>`. This machine's settings already name our marketplace, so rename it in the copy's `marketplace.json` (`ci.md`, "Trying a release's packages locally"). Expected: `web-mcp`, `http-runner` and `mcp-azure` connected, exit 0. With `libexec/http-runner` deleted in the copy: exit 1, naming `plugin:http-runner:http`. With `TERM=linux`, which may print another mark: the same as without. With the trust step left out by hand: exit 1 with the reason about the folder. With a stand-in `claude` first on PATH whose `mcp list` prints `! Connected · tools fetch failed` for one server: exit 1, naming it; an empty list: exit 1, naming all three; good lines that end in `\r`: exit 0. Delete the copy and the stand-in.
- [ ] **Step 3: The job** `plugin-servers` in `harnesses.yml`, on `windows-latest`, `timeout-minutes: 15`: check out this branch, check out `release` into `release/`, set up Node, `npm install -g @anthropic-ai/claude-code@latest`, then the script on `release`. The workflow's comment says what it is for. It isn't a required check.
- [ ] **Step 4: Docs.** `ci.md`: the job, that it checks the last release and not the branch, and that `mcp list` always exits 0. `ci.md` and the ADR also say the limit: the marketplace is added as a folder, so Claude Code starts the servers from there and not from its own copy, as an installed machine does. `AGENTS.md`: name the script on the first line of the `scripts/` entry and leave the next line as it is, where `docs-and-azure-follow-ups` adds text. ADR 0018: "not yet run on Windows" becomes "a weekly job, `plugin-servers` in `harnesses.yml`, checks it; first result pending". `docs/history.md`, "Ideas that still apply": delete the two rows of "Weekly syncs" and the rows "Fail when two decision records have the same number" and "Keep Unix line endings". The Windows row stays until the first run.
- [ ] **Step 5: Commit** `test: check every week that the servers start from their plugins on Windows`
- [ ] **Step 6: Hand over.** Write into flow.md for the supervisor:
  - After the push and before the merge, start `harnesses.yml` by hand on this branch (`gh workflow run harnesses.yml --ref checks-and-ci-follow-ups`). Its `harnesses` job tries the newest opencode, its `plugin-servers` job the start on Windows.
  - After that run, one more commit before the merge: the date, the Claude Code version and the result replace "first result pending" in ADR 0018, and the Windows row in `docs/history.md` is cut down to the bot-check pages. When a server doesn't start, both say so, and it goes to the user, not into a repair here.
  - `/review-code` reads REVIEW.md from main and will report `cleanEnv`: that `GIT_CEILING_DIRECTORIES` stays is approved.
  - GitHub's machine may have a `chromium` on PATH, which web-mcp takes without `WEB_MCP_CHROME`; so that the old Codex package fails there too is not proven, only here.
  - When the `harnesses` job is red on the pushed branch for a reason of the check's own setup (GitHub's Chrome, the session folder), that is the user's question, not a merge.
  - Look at the pull request's own checks: it is the first Windows run with Unix endings in the example files, and it starts both Rust workflows.
  - What shows later: R1 in the first weekly sync whose repository checks fail, R6 in the next weekly sync, R5 in the next release, R10 in the next pull request that changes the lockfile.
  - Text conflict to expect: `docs/history.md` with `http-runner-follow-ups`, which realigns the whole ideas table where this task deletes four rows.
