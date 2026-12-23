# Later flow fixes

<!-- glance -->

```
Plan: Later flow fixes · 5 tasks · ~125 lines · 18 files
 1  [1 Approvals, decisions an…]  [4 /tidy and /learn no lon…]
 2  [2 The built-in review run… ←1]  [5 The sentence about answ… ←1]
 3  [3 `/review-code all` with… ←2]

#  does                                                          files  adds         size
1  Your last two approvals get their line, the build's own dec…  5      nothing new  ~35
2  Claude Code's built-in review gets a snapshot of the uncomm…  3      nothing new  ~35
3  The bloat pass goes, and its few own checks move to the cor…  5      nothing new  ~20
4  /tidy may use the two things its check needs, and /learn st…  2      nothing new  ~20
5  The agent that checks fixes gets the sentence, two agents t…  3      nothing new  ~15
```

<!-- /glance -->

## Design

Small corrections in the flows' texts, no new script and no new file. The only new behaviour: the review hands Claude Code's
built-in review a snapshot of the working tree, made by the script the build already uses.

### Wiring map

| kind            | where                                                                 | what                                                                                              | req |
| --------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --- |
| entry point     | `plugins/flows/steps/finish.toml:19`                                  | a build starts the review as an agent of its own                                                  | R3  |
| call site       | `plugins/flows/skills/review-code/references/lenses.md:21`            | the host's wording is pasted here, for the review only                                            | R3  |
| module touched  | `plugins/flows/steps/decide.toml:45`                                  | what is written once you confirmed the decisions; gets the approval's own line                    | R1  |
| module touched  | `plugins/flows/steps/close.toml:43`                                   | the closing commit; carries the line for the approved pull request, written on the yes            | R1  |
| module touched  | `plugins/flows/steps/execute.toml:52`                                 | copies decisions and small notes; now from the ledger, before it can be deleted                   | R2  |
| module touched  | `tools/harness-compiler/src/templates/hosts/claude-code.ts:21`        | when the built-in review runs, and on what                                                        | R3  |
| call site       | `plugins/flows/skills/review-code/references/lenses.md:36`            | the correctness lens: the built-in where it can run, else today's text; already says both         | R3  |
| module touched  | `plugins/flows/skills/review-code/SKILL.md:98`                        | what every agent of the review is told last: findings belong in the answer                        | R4  |
| module touched  | `plugins/flows/skills/review-code/references/docs.md:43`              | the same for the every-claim pass, which a build starts without opening SKILL.md                  | R4  |
| module touched  | `plugins/flows/skills/review-code/references/lenses.md:101`           | what `all` offers                                                                                 | R5  |
| module touched  | `plugins/flows/skills/review-code/references/harden-all.md:9`         | how much of the security pack is used; the bloat pass goes                                        | R5  |
| module touched  | `plugins/flows/skills/tidy/SKILL.md:41`                               | the list of allowed commands, and the temporary file                                              | R6  |
| module touched  | `plugins/flows/skills/learn/SKILL.md:79`                              | what a suggested check has to say                                                                 | R7  |
| module touched  | `docs/components/flows.md:121`                                        | says when the built-in review runs                                                                | R8  |
| module touched  | `docs/history.md:117`                                                 | two ideas on this list are done, or half done                                                     | R8  |
| module touched  | `plugins/flows/README.md:20`                                          | what `/review-code all` adds                                                                      | R8  |
| must not change | `plugins/flows/scripts/snapshot.mjs:1`                                | used as it is: saves the tree, new files included, and touches neither branch nor index           | R3  |
| must not change | `plugins/flows/references/supervised.md:15`                           | how a supervisor's answer is marked; the new lines follow it                                      | R1  |
| must not change | `plugins/flows/skills/factory/references/stop-table.md:1`             | what the supervisor may answer                                                                    |     |
| must not change | `plugins/flows/skills/review-code/references/pr.md:7`                 | someone else's pull request keeps today's bug review: the built-in can't be given its safety rule | R3  |
| must not change | `plugins/flows/packs/superpowers/skills/executing-plans/SKILL.md:317` | vendored                                                                                          |     |

### Flow

```flow
build    @1,1  Build finished | nothing committed      {stage 1}
review   @2,1  Review agent                            {stage 1}
snap     @3,1  Snapshot | new files included           {new, stage 1}
builtin  @4,1  Built-in review | hunts bugs            {key, stage 1}
lenses   @3,2  Other reviewers                         {stage 1}
verify   @4,2  Verifier | checks every finding         {stage 2}
you      @4,3  You                                     {stage 3}
notes    @3,3  The run's notes                         {db, stage 3}
commit   @2,3  Closing commit                          {stage 3}
build -> review: starts             {stage 1}
review -> snap: takes               {new, stage 1}
snap -> builtin: goes to            {new, hot, stage 1}
review -> lenses: starts            {stage 1}
builtin -> verify: findings         {hot, stage 2}
lenses -> verify: findings          {stage 2}
verify -> you: report               {hot, stage 3}
you -> notes: approvals             {new, stage 3}
notes -> commit: part of            {stage 3}
stage 1: The review saves the uncommitted work and hands it to the built-in review.
stage 2: One verifier checks what all reviewers found.
stage 3: Your last two approvals land in the notes, and the closing commit carries them.
```

### Files

```files
~ plugins/flows/steps/decide.toml  the decisions approval gets its line
~ plugins/flows/steps/close.toml  the pull request approval gets its line, inside the closing commit
~ plugins/flows/steps/execute.toml  decisions and small notes are copied before the ledger can be deleted
~ tools/harness-compiler/src/templates/hosts/claude-code.ts  the built-in review runs on a snapshot
    ~ reviewHost  condition and call of the built-in review
~ plugins/flows/skills/review-code/SKILL.md  findings belong in the answer
~ plugins/flows/skills/review-code/references/docs.md  the same for the every-claim pass
~ plugins/flows/skills/review-code/references/lenses.md  what all offers, and which text its reviewers follow
~ plugins/flows/skills/review-code/references/harden-all.md  no bloat pass; the security pack as guidance only
~ plugins/flows/skills/tidy/SKILL.md  both exceptions named, no empty line in the temporary file
~ plugins/flows/skills/learn/SKILL.md  a suggested check never claims it ran
~ docs/components/flows.md  when the built-in review runs
~ docs/history.md  the ideas that are done
~ plugins/flows/README.md  what all adds
```

### Seams

- What Claude Code can do that other programs can't: resolved in `tools/harness-compiler/src/templates/hosts/claude-code.ts`;
  never seen by the flows' own texts, which only say "the host's review wording".
- Who answered an approval, you or the supervisor: resolved in `plugins/flows/references/supervised.md`; never seen by
  `decide.toml` and `close.toml`, which only write the approval's line.

### Decisions

- **D1** What hunts bugs in a build? → Claude Code's built-in review, on a snapshot (your pick, after the comparison in trial.md)
- **D2** What where it can't run (another program, `all`, a pull request, no snapshot)? → today's review text on today's model, and the report says so
- **D3** Findings that go to a separate reporting tool? → every reviewer is told to write them in its answer (your pick)
- **D4** Where do the last two approvals go? → under **Gates** like every other one; the pull request's inside the closing commit, since nothing may write the notes before it (my call)
- **D5** And in a review you started yourself? → the decisions line stays in its report, where it is today. A pull request made from there has no closing commit, so its approval stays unrecorded (my call)
- **D6** Where are the build's decisions copied from? → its ledger (`progress.md`), before it may be deleted, instead of a closing message that no checked run wrote (my call)
- **D7** The bloat pass? → goes. Under `all` the correctness and lean lenses follow the text for whole repositories, which has the three things only that pass had (my call)
- **D8** The security pack's wording? → guidance only: none of its audits, reviews, scripts or output (my call)
- **D9** /tidy's list? → the two exceptions exactly as they are used, nothing broader; still never a command from a report (my call)
- **D10** /learn's proof? → whoever builds the check shows first that it fails on the old mistake; /learn says where that mistake is (my call)
- **D11** The run's own notes are in the snapshot too? → stays so: git has to know no exception, and a finding about them is dropped like any other that isn't a bug (my call; the comparison ran without such notes)
- **D12** What if the built-in review answers late or without a list of findings? → the review waits for it; with no findings list, today's review text runs and the report says why (your pick)
- **D13** Where does the rule "findings belong in the answer" go, and how is it worded? → in `review-code/SKILL.md` for every agent of the review, and in `docs.md` for the pass a build starts by itself; worded by purpose, so a structured answer stays allowed (your pick)
- **D14** When is the pull request's approval written down? → on the yes, with who answered, just before the closing commit (your pick)
- **D15** Who runs the extra bug checks for a small change, or where no agents can be started? → the one agent that does the whole review; where none can be started, today's review text runs (your pick)
- **D16** Which of the bloat pass's checks does the reviewer for needless code still lack? → searching the whole tree before calling code unused; it gets that rule (your pick)
- **D17** How is the built-in review tried before it ships? → one review, started as an agent the way a build does; a missing built-in stays untried (your pick)
- **D18** The small corrections from the plan review? → all taken; listed in flow.md, Plan review round 1 (your pick)

## Global Constraints

- What Claude Code can do that other programs can't: resolved in `tools/harness-compiler/src/templates/hosts/claude-code.ts`;
  never seen by the flows' own texts, which only say "the host's review wording".
- Who answered an approval, you or the supervisor: resolved in `plugins/flows/references/supervised.md`; never seen by
  `decide.toml` and `close.toml`, which only write the approval's line.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Change only the quoted sentences. A quoted new text goes in word for word, wrapped at 120 characters.
- Every `<!-- overrides … -->` line stays, and stays below the text it belongs to; Task 1, step 3 names the only four that go.
- Never edit `.claude-plugin/`, `.agents/` or anything under `plugins/flows/packs/`.
- One build or test run at a time.
- A composed flow file has at most 19,000 characters; the build fails above that and names the file.
- No stack pack applies: Markdown, TOML text and one TypeScript string.

## Test seams

- `npm run build:harnesses`: catches a file over the limit, a broken override quote, a path that doesn't exist, a step that
  writes a heading its template lacks. Misses whether an agent follows the text.
- `npm test` (the repo and node parts): catches a changed question line, stop table or README tree. Misses the same.
- One review with the built package on a throwaway worktree (Task 2): catches a built-in review that isn't called, gets
  the wrong range or loses findings. Misses other programs, a terminal session, a missing built-in, and large changes.

No new test file and no text search as a check: both would only repeat the new sentences.

## Review Focus

- The review agent starts in another folder than the code under review → the snapshot is taken in the reviewed tree, and the
  built-in reads from its id (tried on 2026-12-23; Task 2, step 4 runs that way).
- The built-in is missing or its call fails → today's brief runs, and the Lenses line says why. Not tried live.
- A build with one task and no executor has no ledger → nothing to copy; `executing.md` isn't opened there.
- A pull request opened later by hand, after "keep the branch" → no approval was asked, so no line.

## Tasks

### Task 1: Approvals, decisions and findings are written down where they are read

**Does:** Your last two approvals get their line, the build's own decisions are copied in time, and reviewers answer in full.
**Delivers:** R1, R2, R4
**Depends on:** none
**Adds:** nothing new
**Size:** ~35

**Files:**

- Modify: `plugins/flows/steps/decide.toml`
- Modify: `plugins/flows/steps/close.toml`
- Modify: `plugins/flows/steps/execute.toml`
- Modify: `plugins/flows/skills/review-code/SKILL.md`
- Modify: `plugins/flows/skills/review-code/references/docs.md`

- [ ] **Step 1: The decisions approval.** In `decide.toml`, the paragraph "Once Ready, write the outcome into flow.md":
      after "each acceptance under **Skipped**," insert:

      > this gate's own line under **Gates** (`- Gate <n>, decisions approved: <date>`),

      Leave `writes` as it is: /review-code's audit template has no **Gates** heading, and its SKILL.md already sends this
      line to **Run verdict**.

- [ ] **Step 2: The pull request approval.** In `close.toml`, **The closing commit**, after "Show that one-file commit and
      make it on the user's yes (for a PR, the gate's)." insert:

      > For a PR, that yes first adds the gate's line under **Gates** (`- Gate <n>, pull request approved: <date>`, with who
      > answered where supervised.md asks for it), and this commit carries it; say so at the gate.

- [ ] **Step 3: The copy.** In `execute.toml`, replace the first sentence under **Rulings and deferred minors** ("When the
      executor finishes, … into flow.md:") with:

      > Once the final review and its fixes are done, or the review is skipped, and before the executor may delete its
      > workspace, copy from its ledger (`progress.md` in that workspace) into flow.md, also when the workspace stays:

      Replace "each line of "Rulings I made" missing from **Rulings**" with "each `Ruling:` line missing from **Rulings**",
      and "each line of "Deferred minors" missing from **Parking lot**" with "each `minor (deferred)` line missing from
      **Parking lot**". The rest of the list stays. After the list, before the markers, add:

      > If the ledger is already gone, write `rulings and deferred minors not copied: ledger gone` under **Skipped**.

      Delete the four markers below it that quote "Rulings I made" and "Deferred minors" (they guard the final message, which
      is no longer read) and put these two in their place; the `fix-loop.md` marker stays:

      ```
      <!-- overrides superpowers/skills/subagent-driven-development/references/final-review.md: "delete this plan's workspace (`rm -rf <workspace>`)" -->
      <!-- overrides superpowers/skills/executing-plans/SKILL.md: "When the final review is clean and its fixes are committed, delete this plan's workspace directory" -->
      ```

- [ ] **Step 4: Findings belong in the answer.** In `review-code/SKILL.md`, Phase 3, after "In one message, start them all."
      insert:

      > The prompt of every agent this review starts, the verifier and the passes' agents included, ends with: "Return every
      > finding in full in your answer (the structured result, when you are asked for one); a separate findings tool doesn't
      > reach the reader."

      In Phase 4, after the first sentence ("One fresh agent that ran no lens gets …") insert:

      > Its prompt ends with Phase 3's sentence about the answer.

      In `docs.md`, **Every claim**, before "Its findings come back to the main session" insert (a build's session runs this pass
      without SKILL.md):

      > Every reviewer and refuter prompt ends with: "Return every finding in full in your answer (the structured
      > result, when you are asked for one); a separate findings tool doesn't reach the reader."

- [ ] **Step 5: Build.** Run `npm ci` once, then `npm run build:harnesses`. Expected: exit 0. Read the six changed paragraphs once in the built files (`.claude-plugin/flows/references/deciding.md` and `executing.md`,
      `.claude-plugin/flows/skills/review-code/SKILL.md` and its `references/docs.md`): each reads as one text with its neighbours.

- [ ] **Step 6: Commit** the five files: "Write down the last two approvals, copy the build's own decisions before their file is
      deleted and keep every reviewer's findings in its answer."

### Task 2: The built-in review runs on a snapshot

**Does:** Claude Code's built-in review gets a snapshot of the uncommitted work, so it can run inside a build.
**Delivers:** R3, R8
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~35

**Files:**

- Modify: `tools/harness-compiler/src/templates/hosts/claude-code.ts`
- Modify: `docs/components/flows.md`
- Modify: `docs/history.md`

- [ ] **Step 1: When and how it runs.** In `claude-code.ts`, replace the second paragraph of `reviewHost` (from "For
      `/review-code`'s correctness lens" to "its neutral default brief.") with:

      > For `/review-code`'s correctness lens under `branch`, use the built-in `code-review` skill when it is available and you
      > can start agents. First run `node "<flow-root>/scripts/snapshot.mjs"` in the tree under review: it saves that tree,
      > uncommitted and new files included, and prints an id. Then call the skill yourself through Skill, beside the lens agents
      > you start, as `high <merge-base>..<id>` (never `--comment` or `--fix`; never `max` or `ultra` unless the user asked). It
      > runs forked, takes its diff from that id and returns findings with a file, a line and a failure scenario each; those are
      > the lens's candidates. When the call returns only an agent's name, wait for its findings before Phase 4. The lens
      > brief's extra checks go to one `general-purpose` agent on the same diff; for a small diff they stay in the combined
      > agent. In every other case (`all`, `pr`, no built-in, no agents, the snapshot or the call fails, or neither findings nor
      > a plain "no findings" come back), the lens takes its neutral default brief.

- [ ] **Step 2: The docs.** In `docs/components/flows.md`, **/review-code**, replace the condition "for a `branch` review
      against the default branch on a clean tree" with "for a `branch` review, on a snapshot of the working tree
      (`scripts/snapshot.mjs`), so uncommitted and new files count". In `docs/history.md` delete the row "Let it use Claude
      Code's own code review inside a build."

- [ ] **Step 3: Build.** `npm run build:harnesses`, exit 0. Read the new paragraph once in the built
      `.claude-plugin/flows/skills/review-code/references/lenses.md`, between its neighbours.

- [ ] **Step 4: Try it** (one paid review). `git worktree add --detach <scratchpad>/try HEAD`; in it, plant a bug in one
      existing `.mjs` file under `scripts/` and write one new, untracked `.mjs` file there with another. Start one
      `general-purpose` agent on opus from this session, in this checkout, with a prompt that says: a flow
      started it; read the built `.claude-plugin/flows/skills/review-code/SKILL.md` and do Phases 1, 3, 4 and 5 as **Started
      by a flow** says; target `branch`, the worktree's path, base `<HEAD sha>`, no flow.md, intent "none", checks "none
      documented", execution not native; and also return the exact arguments of its `code-review` call, the result of that call word for word, and which agent ran the
      extra checks. It isn't told that bugs were planted.
      Expected: a call with `high <sha>..<sha>`; both planted bugs in that result and in the returned screen, the built-in named on the Lenses
      line; the extra checks in the combined agent; `git status --short` in the worktree lists the same two files plus the
      audit file, nothing staged, and `git branch` is as before. Then `git worktree remove --force <scratchpad>/try`.

- [ ] **Step 5: Commit** the three files: "Let /review-code use Claude Code's built-in review inside builds, on a snapshot of
      the uncommitted work."

### Task 3: `/review-code all` without the repeated pass

**Does:** The bloat pass goes, and its few own checks move to the correctness and lean lenses.
**Delivers:** R5, R8
**Depends on:** Task 2
**Adds:** nothing new
**Size:** ~20

**Files:**

- Modify: `plugins/flows/skills/review-code/references/lenses.md`
- Modify: `plugins/flows/skills/review-code/references/harden-all.md`
- Modify: `plugins/flows/README.md`
- Modify: `docs/components/flows.md`
- Modify: `docs/history.md`

- [ ] **Step 1: The two lenses.** In `lenses.md`, **`all`**, after the first paragraph add:

      > There is no diff here: where their briefs name ponytail-review, correctness and lean follow
      > `<packs>/ponytail/skills/ponytail-audit/SKILL.md`, written for a whole repository. Correctness also takes its
      > **Speed** item, lean its section 3 rule for calling code unused. Files they didn't read go on the report's "Not
      > checked" line.

      In the table's hardening row, "sharp edges, bloat, architecture" becomes "sharp edges, architecture".

- [ ] **Step 2: The pass.** In `harden-all.md` delete the **Bloat** item. Replace "in its guidance mode (never its six-phase
      audit, output directory or ledger)" with "in its guidance mode only: none of its audits or reviews (unit, diff,
      six-phase), scripts, output folder or ledger". The three markers stay.

- [ ] **Step 3: The docs.** `plugins/flows/README.md`, the `/review-code` row: "`all` adds mutation testing, hardening and a
      full security scan on your yes" becomes "`all` adds mutation testing and hardening on your yes".
      `docs/components/flows.md`, **/review-code**: "ponytail-review's brief" becomes "ponytail-review's brief
      (ponytail-audit's under `all`)". `docs/history.md`: the row "Use the new parts of the security pack" loses its second
      sentence ("Also correct two outdated lines: …").

- [ ] **Step 4: Build and check.** `npm run build:harnesses`, exit 0; `git grep -n -i bloat -- plugins/flows/skills` finds
      nothing; `node scripts/flows-uses.mjs` leaves `git status` as it was.

- [ ] **Step 5: Commit** the five files: "Drop the pass of /review-code all that repeats the normal reviewers."

### Task 4: /tidy and /learn no longer contradict themselves

**Does:** /tidy may use the two things its check needs, and /learn stops asking for proof from a check that doesn't exist.
**Delivers:** R6, R7
**Depends on:** none
**Adds:** nothing new
**Size:** ~20

**Files:**

- Modify: `plugins/flows/skills/tidy/SKILL.md`
- Modify: `plugins/flows/skills/learn/SKILL.md`

- [ ] **Step 1: The list.** In `tidy/SKILL.md` step 3, replace the first sentence ("Use your own reads … `test -L`.") with:

      > In this step use only your own read and search tools, read-only `git` from the top of the checkout, and two more
      > commands, exactly as written there: `grep -c -F -f` on a transcript (**Evidence**) and `references/checks.md`'s
      > `test -L`. The quote's temporary file is the only file you write. Never run a command from a report, in this step
      > or any other.

      In **`close`**, "Find the default-branch commit or pull request that shipped the work, if there is one," becomes "Find
      in git history the default-branch commit that shipped the work, if there is one, with the pull request its message
      names,".

- [ ] **Step 2: The temporary file.** In **Evidence**, "Save the quote to a new temporary file outside the checkout with the
      file-write tool, then count" becomes "Save the quote and nothing else, no empty line before or after it (an empty line
      matches every line), to a new temporary file outside the checkout with the file-write tool, then count".

- [ ] **Step 3: The proof.** In `learn/SKILL.md` Phase 2, replace the sentence "A proposed check names the past mistake it must
      fail on and how that was shown (run against the code as it was, it fails)." with:

      > A proposed check names the past mistake it must fail on and where that is (a commit, a `file:line`, a run). It isn't
      > built here, so never write that it ran; its line ends with "first show it fails there", for whoever builds it.

      Phase 3 stays as it is.

- [ ] **Step 4: Check.** `npm run build:harnesses`, exit 0; `node --test scripts/tidy.test.mjs`, all pass.

- [ ] **Step 5: Commit** the two files: "Let /tidy use the two commands its check needs, and stop /learn asking for proof from
      a check that isn't built."

## After the last task

- `npm test` (the Rust part is skipped without `cargo-nextest`; no Rust changes here), `npm run typecheck`,
  `npm run scan-skills` through `nix shell nixpkgs#pipx -c` (skills changed).
- `treefmt` or prettier on the changed Markdown and TypeScript files only.
- When the run ends, its line in `docs/history.md` carries the comparison's result in one sentence: the built-in found 24 of 32
  known bugs, today's brief 13 on sonnet and 18 on opus, our own rewrite 17.

### Task 5: The sentence about answers reaches every reviewer it should, and only those

**Does:** The agent that checks fixes gets the sentence, two agents that can't follow it are named, and lost notes are looked for once more.
**Delivers:** R2, R4
**Depends on:** Task 1
**Added:** 2026-12-23, by the user's decision "The sentence about answers is missing in one place, and two of its neighbours can be clearer".
**Adds:** nothing new
**Size:** ~15

**Files:**

- Modify: `plugins/flows/skills/review-code/references/fix.md`
- Modify: `plugins/flows/skills/review-code/SKILL.md`
- Modify: `plugins/flows/steps/execute.toml`

- [ ] **Step 1:** `fix.md`, **The check**: the prompt ends with Task 1's sentence about the answer.
- [ ] **Step 2:** `review-code/SKILL.md`, Phase 3: the sentence goes to every agent except the built-in review, whose call
      has no room for it, and `flows:spec-compliance-checker`, which returns a short record.
- [ ] **Step 3:** `execute.toml`: when the ledger is gone, copy from the executor's final message; only when that has no
      lists either, write the line under **Skipped**.
- [ ] **Step 4:** `npm run build:harnesses`, exit 0; `npm test`, all pass. Commit the three files.
