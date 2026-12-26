# review-code-follow-ups: the parked items

The parked follow-ups of /review-code: its passes, lenses, verifier, parallel fixes and the claim checker.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. ff-5a

- **What:** /review-code on a pull request tells every agent to read code 'only with `git show`', while other sentences of the same skill ask those agents for `git cat-file`, `git ls-tree` and `git grep` at the head commit. The closed list contradicts its neighbours.
- **Source:** `docs/features/later-flow-fixes/grounding/repeats-and-rules.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/review-code/references/pr.md:7-8: 'every agent gets the PR's head sha and reads code only with `git show <head sha>:<path>`'. Against it: pr.md:12-13 (`git cat-file --batch`, `git ls-tree -z`), references/lenses.md:80-81 ('names are searched with `git grep` at the head sha'), references/docs.md:60-61 (`git ls-tree <head sha>`). The sentence moved from SKILL.md to pr.md in #283 and kept its wording.
- **Files:** `plugins/flows/skills/review-code/references/pr.md`
- **Note:** Keep the intent (never the local tree, never a checkout): e.g. 'reads code only from the head sha, with read-only git (`git show <head sha>:<path>`, `git ls-tree`, `git grep`, `git cat-file`)'.

## 2. ff-5e

- **What:** In /review-code all's hardening pass, the security pack lets a candidate become 'confirmed' only after it was reproduced by running code in a sandbox, while the pass forbids running target code. So most candidates end as 'needs validation', which the report lists without severity and which cannot be picked for fixing.
- **Source:** `docs/features/later-flow-fixes/grounding/repeats-and-rules.md`
- **Kind and size:** wording, small; **choice open**
- **Seen:** plugins/flows/skills/review-code/references/harden-all.md:16-17 ('reads source and runs no target code'), :18-20 (the verifier uses the pack's `confirmed`, `needs_validation` and `rejected` branches), :31-32 ('Its `needs_validation` records have no severity and no fix to pick'). Pack: plugins/flows/packs/security-audit/skills/security-audit/VALIDATION-AND-REPORTING.md:66 ('`confirmed`: source-grounded vulnerabilities with complete local execution evidence') and :35 ('independently reproduce the minimum observed'). The grounding marks the consequence as inferred; no `all` run was tried.
- **Files:** `plugins/flows/skills/review-code/references/harden-all.md`, `plugins/flows/skills/review-code/references/report.md`, `docs/components/flows.md`
- **Note:** Choice: let a source-traced candidate that the verifier could not refute enter the table as `plausible` with a severity, so it can be picked; or keep the pack's rule and say so in the offer. A sentence that contradicts the pack needs an `<!-- overrides … -->` marker with an exact quote (checkOverrides in the repository checks). Whether it really happens is unmeasured: an `all` run with the hardening pass is a billed run (see ff-5f, ff-5j for the same pass).

## 3. ff-5f

- **What:** Under /review-code all, a candidate from the security-domains pass is verified twice: first by the pass's own verifier per candidate, then by the review's general verifier in Phase 4.
- **Source:** `docs/features/later-flow-fixes/grounding/repeats-and-rules.md`
- **Kind and size:** wording, tiny; **choice open**
- **Seen:** plugins/flows/skills/review-code/references/harden-all.md:18-20 ('Each candidate then goes to a fresh verifier that did not hunt it'). plugins/flows/skills/review-code/SKILL.md:108 ('Run those the user says yes to; their findings join the candidates'), :114 ('One fresh agent that ran no lens gets every candidate') and :122-123 ('Security findings, those of the security domains included, keep their own severity').
- **Files:** `plugins/flows/skills/review-code/SKILL.md`, `plugins/flows/skills/review-code/references/harden-all.md`
- **Note:** Choice: the pack's verdict stands and Phase 4 only merges duplicates and drops what a recorded decision settles; or drop the pack's verifier and let Phase 4 do it (loses the pack's record schema). Decide together with ff-5e and ff-5j: all three change the same paragraph.

## 4. ff-5g

- **What:** Under /review-code all, two optional passes run the same per-requirement check over the same documents (README, CLAUDE.md): the every-claim pass checks them against the code, the deep tests pass against the tests. Requirements are extracted twice, with one agent per requirement each time.
- **Source:** `docs/features/later-flow-fixes/grounding/repeats-and-rules.md`
- **Kind and size:** wording, small; **choice open**
- **Seen:** plugins/flows/skills/review-code/references/docs.md:28 ('under `all`, on every scoped doc') with :36-41 (spec-compliance.md, the scope's code as target, the doc as the spec). plugins/flows/skills/review-code/references/tests-all.md:31-33 ('tob `spec-to-code-compliance` with the spec (a `docs/features/*/` spec, CLAUDE.md, README) and the tests as the implementation'). Both are offered by lenses.md:103-107.
- **Files:** `plugins/flows/skills/review-code/references/tests-all.md`, `plugins/flows/skills/review-code/references/docs.md`, `plugins/flows/references/spec-compliance.md`, `plugins/flows/skills/review-code/references/lenses.md`
- **Note:** Choice: one extraction whose requirement list both passes use (the second pass then only asks 'does a test check it'), or one checker per requirement that answers both questions, or leave it and state the double cost in the offer. docs/history.md:117 holds a larger idea for the same code: replace the one-agent-per-claim check altogether (a plain model was as good for an eighth of the cost). If that is taken, this item and ff-7 change shape.

## 5. ff-5h

- **What:** Under /review-code all there is no diff, but the security lens is told to review 'the diff from Phase 1' (and Claude Code's built-in security review reports only what a change newly adds), and the risk lens works 'over the change'. Only the correctness and lean lenses got wording for a whole repository.
- **Source:** `docs/features/later-flow-fixes/grounding/repeats-and-rules.md`
- **Kind and size:** wording, small; **choice open**
- **Seen:** plugins/flows/skills/review-code/references/lenses.md:68-70 ('with the diff from Phase 1 in place of a branch diff a skill builds itself'), :72 ('pstack `blast-radius` over the change'), and the 'Runs when' column :13-14 ('the diff touches …'). The `all` section :98-101 rewrites only correctness and lean. Phase 1 under `all` is 'every tracked file' (SKILL.md:70). Host wording: tools/harness-compiler/src/templates/hosts/claude-code.ts:15-16 ('use `security-review` when available; otherwise ... check the scoped diff').
- **Files:** `plugins/flows/skills/review-code/references/lenses.md`, `tools/harness-compiler/src/templates/hosts/claude-code.ts`, `docs/components/flows.md`
- **Note:** Choice for security under `all`: never the built-in skill (it filters to new code), but the fallback brief over the scope's files; or skip the lens and rely on the hardening pass, which is only run on a yes. For risk: skip it under `all` (nothing changed) or run only its hot-path and public-interface points on the scope. The built-in skill's 'ONLY newly added' rule was read in the Claude Code 2.1.353 binary, not in this repository. Changing claude-code.ts needs `npm run check:harnesses` (AGENTS.md).

## 6. ff-5i

- **What:** The hardening pass of /review-code all runs the vendored architecture skill 'report part only'. That part still writes an HTML page to the temp folder, opens it in the browser and asks the user 'Which of these would you like to explore?'; the flow wants findings for its table and no question. No override says so.
- **Source:** `docs/features/later-flow-fixes/grounding/repeats-and-rules.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/review-code/references/harden-all.md:24-26 ('mattpocock `improve-codebase-architecture`, report part only (its grilling runs later, on a pick)'); the file's only marker for that pack is :39, about the grilling. Pack: plugins/flows/packs/mattpocock-picks/skills/improve-codebase-architecture/SKILL.md:39 ('Write a self-contained HTML file to the OS temp directory ... Open it for the user') and :60 ('After the file is written, ask the user: "Which of these would you like to explore?"').
- **Files:** `plugins/flows/skills/review-code/references/harden-all.md`
- **Note:** Say: its step 1 (Explore) only; each candidate comes back as a finding with files, problem and solution; no HTML file, nothing opened, no question. Add `<!-- overrides mattpocock-picks/skills/improve-codebase-architecture/SKILL.md: "…" -->` markers quoting the two pack sentences exactly; the repository check fails on a quote that doesn't match. The pack's step 1 also calls the Skill tool for 'codebase-design' (pack SKILL.md:13); check whether that skill ships in the pack while there.

## 7. ff-5j

- **What:** The security pack tells its user to state the number of agents, the model and the expected time and wait for approval before starting agents. /review-code all already asks before the hardening pass, so the user may be asked twice. The count also can't be given at that offer, because the domain files are picked only inside the pass.
- **Source:** `docs/features/later-flow-fixes/flow.md`
- **Kind and size:** wording, small
- **Seen:** Pack: plugins/flows/packs/security-audit/skills/security-audit/SKILL.md:70 ('Before launching agents, tell the user how many, the model, and the expected time, then wait for approval'). plugins/flows/skills/review-code/SKILL.md:104-108 offers the passes 'with your recommendation and each one's cost in agents'. plugins/flows/skills/review-code/references/harden-all.md:11-13 picks the domain files inside the pass; :14 and :18 start one hunter per file and one verifier per candidate, with no model named; its two markers (:21-22) don't cover the approval sentence.
- **Files:** `plugins/flows/skills/review-code/references/harden-all.md`, `plugins/flows/skills/review-code/SKILL.md`, `plugins/flows/skills/review-code/references/lenses.md`
- **Note:** The run's grounding gives the fix (repeats-and-rules.md, 'Approval'): pick the domain files before the offer; offer 'one hunter per file, then one verifier per candidate, on <model>'; add 'that yes is the pack's approval' with an override marker quoting the pack sentence. It needs a model for hunters and verifiers, which the file lacks today. Same paragraph as ff-5e and ff-5f.

## 8. ff-6a

- **What:** /review-code names a model for every lens but none for the agent that verifies all findings in Phase 4.
- **Source:** `docs/features/later-flow-fixes/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/review-code/SKILL.md:114: 'One fresh agent that ran no lens gets every candidate …' — no model. The lens table has a Model column (references/lenses.md:7-17); the review agent a flow starts has one (plugins/flows/steps/finish.toml, step 3: '{{model:strongest}}'). The fix-check agent in references/fix.md:32 has none either.
- **Files:** `plugins/flows/skills/review-code/SKILL.md`, `plugins/flows/skills/review-code/references/fix.md`
- **Note:** The obvious pick is {{model:strongest}}: the verifier decides what the user sees. Use the token, never a model name (neutral sources). Consider naming the fix-check agent's model in the same change.

## 9. ff-6b

- **What:** /review-code doesn't say whose severity counts for a naming finding when the verifier's judgment differs from the fixed severities in the naming rules.
- **Source:** `docs/features/later-flow-fixes/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/references/naming.md:34-39 fixes severity and bucket per kind of naming finding. plugins/flows/skills/review-code/SKILL.md:115 only hands naming.md to the verifier; the one severity rule in Phase 4 is for security (:122-123: 'Security findings ... keep their own severity'). references/report.md:8-10 names naming.md for the bucket, not for the severity.
- **Files:** `plugins/flows/skills/review-code/SKILL.md`
- **Note:** One sentence beside the security one: a naming finding's severity and bucket come from naming.md. More generally, no sentence says who sets the severity of any other finding (lens or verifier); the planner may settle that in the same line.

## 10. ff-6c

- **What:** /review-code doesn't say what happens to a finding in code the reviewed change did not touch: kept, dropped or parked.
- **Source:** `docs/features/later-flow-fixes/flow.md`
- **Kind and size:** wording, tiny; **choice open**
- **Seen:** No rule in plugins/flows/skills/review-code/: a search for 'untouched', 'pre-existing', 'unchanged code', 'outside the diff' finds only the red-check rule (references/checks.md:13). SKILL.md:67-69 puts 'what the change should have touched and didn't' in scope; Phase 4 (:119-122) drops only candidates without a case or settled by a decision. For names the rule exists (plugins/flows/references/naming.md:7-8: 'Names that already existed are out of scope').
- **Files:** `plugins/flows/skills/review-code/SKILL.md`, `plugins/flows/skills/review-code/references/lenses.md`, `plugins/flows/skills/review-code/references/report.md`
- **Note:** Choice that changes the report: keep it as a normal finding, keep it as 'worth doing' marked older than the change, move it to the Parking lot, or drop and count it. The correctness brief already limits bugs to callers the code supports (lenses.md:42-43). The built-in code-review has its own behaviour here that this text can't change.

## 11. ff-6d

- **What:** /review-code's docs lens runs only when a doc or an already documented command, path or flag changed. A change that adds a new command or flag and documents it nowhere doesn't start the lens, so the missing doc goes unreported.
- **Source:** `docs/features/later-flow-fixes/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/review-code/references/lenses.md:12: 'docs | a doc, an instruction file, a manifest description, or a documented command, path or flag changed'. Phase 1 does put 'the docs that describe it' in scope (SKILL.md:68-69), but the table decides which lens runs.
- **Files:** `plugins/flows/skills/review-code/references/lenses.md`
- **Note:** E.g. '…, or a command, path, flag or config key was added or a documented one changed'. Check references/docs.md's Claims part says what the lens does with behaviour no doc mentions.

## 12. ff-6e

- **What:** For a small change /review-code uses one combined agent that runs every lens brief itself. The tests brief names an agent (`flows:pr-test-analyzer`), and the combined agent isn't told to follow that agent's file instead of starting it.
- **Source:** `docs/features/later-flow-fixes/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/review-code/references/lenses.md:23-26 ('Small diff ... One fresh agent on {{model:strongest}} runs every lens that applies, one brief after another') has no such sentence; the neighbouring paragraph for a flow-started agent that can't start agents has it (:28-30: 'where a brief names an agent, it follows that agent's file in `<flow-root>/agents/`'). The tests brief: :54 ('Agent `flows:pr-test-analyzer`').
- **Files:** `plugins/flows/skills/review-code/references/lenses.md`
- **Note:** Move the clause so it holds for both combined cases. The same question applies to briefs that name a skill (security: `security-review`, docs: claude-md-improver read by path).

## 13. ff-6f

- **What:** When the tree under review is another worktree than the folder the session started in, Claude Code's built-in `security-review` skill builds its diff from the starting folder and so reviews the wrong branch.
- **Source:** `docs/features/later-flow-fixes/flow.md`
- **Kind and size:** bug, small
- **Seen:** plugins/flows/skills/review-code/references/lenses.md:68-70 only says the agent uses 'the diff from Phase 1 in place of a branch diff a skill builds itself' (unchanged since 26a21a4e, 2026-11-06, so the trial's reviewer met the problem with this sentence in place). tools/harness-compiler/src/templates/hosts/claude-code.ts:15 names `security-review` without a word on the folder. A flow-started review is told to work in the given tree 'whatever folder you start in' (SKILL.md:50-52), which is the case that triggers it.
- **Files:** `plugins/flows/skills/review-code/references/lenses.md`, `tools/harness-compiler/src/templates/hosts/claude-code.ts`, `docs/components/flows.md`
- **Note:** The wording can be fixed here (e.g. when the tree isn't the session's folder, don't call the skill: follow its checks from the fallback wording with Phase 1's diff and the tree's path; or tell the agent the skill's preloaded diff is of another branch and to discard it). Proving it needs a live Claude Code review started from one checkout on another worktree's branch, a billed model run; the built-in skill's text isn't in this repository. Changing claude-code.ts needs `npm run check:harnesses`.

## 14. ff-7

- **What:** The shared spec-compliance procedure starts one checker agent per requirement. That agent's file tells it to write its analysis with the Write tool 'to the path you are given', but the procedure hands it no path.
- **Source:** `docs/features/later-flow-fixes/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/references/spec-compliance.md:17-20: step 2 provides 'its quote, source, relevant code paths and the pack's reporting resources', no path. plugins/flows/agents/spec-compliance-checker.md:79: 'The analysis, written with the Write tool to the path you are given. This is the deliverable.' Its tools include Write (line 4).
- **Files:** `plugins/flows/references/spec-compliance.md`, `docs/components/flows.md`
- **Note:** The fix belongs in spec-compliance.md step 2 only (say where each analysis goes, outside the checkout, or that none is written). review-code's docs.md and tests-all.md only point at that procedure and need no change. The agent file itself is vendored from tob (tools/upstream-sync/src/sources.ts:285) and must not be edited. /evaluate already solved its own case: plugins/flows/skills/evaluate/references/claim.md:11-12 says 'write no file'. docs/history.md's idea row 'Replace the check that starts one agent for each claim ... Its agent may also write files anywhere' (run evaluate-doc-vs-code) covers the same agent: if that larger idea is done, this line goes away with it. ff-9 is the same line.

## 15. ff-9

- **What:** The review report of the same run parks the same line as its flow.md: the spec-compliance procedure gives the per-requirement checker no path for the analysis it must write.
- **Source:** `docs/audits/2026-12-23-review-later-flow-fixes.md`
- **Kind and size:** wording, tiny
- **Seen:** docs/audits/2026-12-23-review-later-flow-fixes.md:49-50 repeats docs/features/later-flow-fixes/flow.md:207 word for word. Still so in the code: plugins/flows/references/spec-compliance.md:17-20 gives no path; plugins/flows/agents/spec-compliance-checker.md:79 asks for one.
- **Files:** `plugins/flows/references/spec-compliance.md`
- **Note:** Duplicate of ff-7: one change settles both, plan it once.

## 16. ff-m1

- **What:** Claude Code's built-in code review returns at most 10 findings and can't be told to leave vendored (copied) files out. On a change that touches many vendored files, such as a sync, those files can use up the 10 and push real findings out. The review fixed only what happens to such a finding afterwards and wrote that the crowding stays.
- **Source:** `docs/audits/2026-12-23-review-later-flow-fixes.md`
- **Kind and size:** question, small; **choice open**
- **Seen:** docs/audits/2026-12-23-review-later-flow-fixes.md:13, finding 1, fix column: 'The crowding itself stays.' The fixed half is in tools/harness-compiler/src/templates/hosts/claude-code.ts:26-27 ('except that one on a file Phase 1 skips names its upstream or sync transform, or is dropped'). The call is still `high <merge-base>..<id>` with nothing that narrows the files (claude-code.ts:24), and plugins/flows/scripts/snapshot.mjs:43-50 saves every tracked and new file, vendored ones included. docs/components/flows.md:148-153 doesn't name the limit.
- **Files:** `tools/harness-compiler/src/templates/hosts/claude-code.ts`, `plugins/flows/scripts/snapshot.mjs`, `plugins/flows/tests/snapshot.test.mjs`, `docs/components/flows.md`
- **Note:** Borderline: the report counts finding 1 as fixed and the user picked that fix, so this half was accepted, not parked in the Parking lot. The report rates it 'plausible; not seen', with one change of that shape in history (53924a66, 123 files). Choices: leave it and name the limit in flows.md; let the snapshot keep vendored paths at their merge-base state so they drop out of the diff; or take the flow's own brief when most changed files are vendored. Whether the built-in really caps at 10 was read in two transcripts only; proving a fix needs a paid review run.

## 17. sf-6

- **What:** The mutation probe of `/review-code all` still builds its scratch copy from `git stash create` and copies new files in by hand, although the snapshot script now does both in one call (and copes with cases `git stash create` fails on).
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/review-code/references/tests-all.md:25-27: "Mutants run in a scratch `git worktree` of `git stash create` (HEAD when the tree is clean) with the scope's untracked files copied in". plugins/flows/scripts/snapshot.mjs:43-50 saves tracked changes and untracked files in one commit id.
- **Files:** `plugins/flows/skills/review-code/references/tests-all.md`, `docs/components/flows.md`
- **Note:** Write the call as `node "<flow-root>/scripts/snapshot.mjs"` so the build's path check resolves it. The file was last changed in #114, so nothing else has touched it. Pair with sf-5 (dependencies in the scratch worktree).

## 18. sf-20

- **What:** The rule for fixing review picks in parallel worktrees gives each fixer a base snapshot id, but doesn't say what to do when git has already deleted that snapshot (git's clean-up may do so after a pause of more than two weeks).
- **Source:** `docs/features/smaller-flows/flow.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/review-code/references/fix.md:18-26 (**Fixes in parallel**) names the base and the older-run case ("take a new snapshot first") but not a base git no longer has; the files check does cover it (plugins/flows/steps/deviations.toml:41-42) and so does /fix's proof (fix/SKILL.md:120-121).
- **Files:** `plugins/flows/skills/review-code/references/fix.md`, `docs/components/flows.md`
- **Note:** One clause fits the existing sentence: when git no longer has the base, take a new snapshot first and write its id in place of the line's base, as for an older run's line. Same line as sf-22.

## 19. sf-22

- **What:** The review report's own parked line: the rule for fixing picks in parallel doesn't say what to do when git no longer has the base snapshot (a run paused for more than two weeks).
- **Source:** `docs/audits/2026-12-23-review-smaller-flows.md`
- **Kind and size:** wording, tiny
- **Seen:** Same text as today: plugins/flows/skills/review-code/references/fix.md:18-26 has no word on a base git has deleted.
- **Files:** `plugins/flows/skills/review-code/references/fix.md`, `docs/components/flows.md`
- **Note:** Duplicate of sf-20 (the run copied this line into its own parking lot); one change settles both. The report's six numbered findings are all marked fixed and are not listed.

## 20. sf-m1

- **What:** The review's finding about `interrogate` had an optional second half that nobody applied: the last paragraph of /review-code's checks reference still tells a build flow to offer the `interrogate` pass, although the shared finish step says the same and is the only place that gives the path.
- **Source:** `docs/audits/2026-12-23-review-smaller-flows.md`
- **Kind and size:** wording, tiny
- **Seen:** The report's fix for finding 6 (docs/audits/2026-12-23-review-smaller-flows.md:15) reads "Optional, and it reopens refuted.md:31: also delete the last paragraph of checks.md, since finish.toml says the same." The required half is done: plugins/flows/skills/review-code/SKILL.md:6 (`uses`) no longer names `pstack-picks:interrogate`, and plugins/flows/README.md:111 lists only `blast-radius, principle-boundary-discipline` for review-code. The optional half is not: plugins/flows/skills/review-code/references/checks.md:28-29 still says "In a flow whose code got no per-task reviews (built natively, or as one task), also offer `interrogate` before its review agent starts, from the path the flow's finishing step gives", and plugins/flows/steps/finish.toml:16-18 says the same with the path.
- **Files:** `plugins/flows/skills/review-code/references/checks.md`, `docs/components/flows.md`
- **Note:** Borderline as a parked line: the report counts finding 6 as fixed and calls this half optional. A recorded decision of the run chose to keep both copies (docs/features/smaller-flows/grounding/refuted.md:31, binding through plan.md:211), so deleting the paragraph reverses that decision; the planner may want the user's word first or drop it. Nothing breaks either way: the two copies agree, and finish.toml step 2 sends the build flow into checks.md, so the agent reads both. If the paragraph goes, check that the sentence in finish.toml still covers 'one task' and 'built natively'. No other parked line is missing: I matched all 21 bullets of flow.md's Parking lot (lines 238-278, the six Contradictions and the three 'Gaps' split) and the report's one Parking-lot line and one parking-lot 'Settled' line against sf-1 to sf-23. The report's findings 1 to 5 are fixed in the code (plugins/flows/steps/deviations.toml:37 and :41-42; plugins/flows/skills/fix/SKILL.md Phase 5 step 3; plugins/flows/tests/snapshot.test.mjs:99, :107, :116).

## 21. hr-1a

- **What:** /review-code's optional "every claim" pass on documents starts one checker agent per claim, plus a reviewer and one refuter per claimed divergence. A measurement for the same job in /evaluate showed one plain model with a careful prompt scoring the same for about an eighth of the cost, so the pass should be replaced by a single plain check.
- **Source:** `docs/history.md`
- **Kind and size:** wording, medium; **choice open**
- **Seen:** Still there: plugins/flows/skills/review-code/references/docs.md:26-46 ("## Every claim"; :41-42 "one checker per requirement and one reviewer of uncovered behaviour, on {{model:standard}}, plus one refuter per claimed divergence"), plugins/flows/references/spec-compliance.md:14-23 (dispatch per requirement, refuter per divergence), lenses.md:107 (pass table), review-code/SKILL.md:106-108 (offer). The first list's files miss three places that name the pass: plugins/flows/steps/finish.toml:43-44 (a build flow offers the every-claim pass), review-code/references/report.md:46-47 (counts claims "that no every-claim pass has checked"), review-code/references/pr.md:9 ("every-claim checker and refuter prompt"). /evaluate already has the plain version: plugins/flows/skills/evaluate/references/claim.md:3 "No agent runs for a claim: this session looks itself", docs/components/flows.md:125-127.
- **Files:** `plugins/flows/skills/review-code/references/docs.md`, `plugins/flows/skills/review-code/references/lenses.md`, `plugins/flows/skills/review-code/references/report.md`, `plugins/flows/skills/review-code/references/pr.md`, `plugins/flows/skills/review-code/SKILL.md`, `plugins/flows/steps/finish.toml`, `plugins/flows/references/spec-compliance.md`, `plugins/flows/skills/review-code/references/tests-all.md`, `plugins/flows/skills/evaluate/references/claim.md`, `plugins/flows/README.md`, `docs/components/flows.md`
- **Note:** Open choices: who does the plain check (the docs lens, one fresh agent, or the session as /evaluate's claim.md does), whether a refuter stays, and whether the tests pass "Requirements" (tests-all.md:31-39), which uses the same spec-compliance.md workflow, changes too. spec-compliance.md can be deleted only if that pass changes as well; then hr-1b has nothing left to fix. Do not delete plugins/flows/agents/spec-compliance-checker.md: /evaluate's claim.md:11 reads it by its headings and tools/upstream-sync/src/sources.ts:290-297 fails the sync when they move. review-code/SKILL.md:101 exempts `flows:spec-compliance-checker` from the answer sentence and needs the same edit. claim.md is listed as the text to reuse, it may stay unchanged. After the change: `npm run scan-skills`.

## 22. hr-1b

- **What:** The claim checker agent that /review-code starts has the Write tool and is told to write its analysis "to the path you are given", but no step gives it a path. It can therefore write a file anywhere.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** plugins/flows/agents/spec-compliance-checker.md:4 "tools: Read, Grep, Glob, Write" and :79 "The analysis, written with the Write tool to the path you are given". plugins/flows/references/spec-compliance.md:17-20 passes quote, source and code paths, no output path. docs/features/later-flow-fixes/flow.md:207 still parks it: "step 2 gives the claim checker no path for the analysis it must write".
- **Files:** `tools/upstream-sync/src/adapters/tob.ts`, `tools/upstream-sync/src/adapters/tob.test.mjs`, `plugins/flows/references/spec-compliance.md`, `plugins/flows/agents/spec-compliance-checker.md`, `docs/components/packs.md`
- **Note:** The agent file is vendored: tools/upstream-sync/src/adapters/tob.ts:109-115 writes it, so a change (drop Write from `tools:`, replace the "What you produce" section) goes into that adapter, not into the .md by hand. The alternative is naming an output path in spec-compliance.md. Becomes moot for the docs pass if hr-1a removes the per-claim agents, but tests-all.md still starts the checker. evaluate/references/claim.md:11-12 reads the file by its section headings ("The verdict is the whole job" to "Grounding"), so keep those.

## 23. hr-2a

- **What:** The vendored security pack now has a review mode for a single change (diff review). /review-code's security lens does not use it: it runs the host's built-in security review or a two-line fallback.
- **Source:** `docs/history.md`
- **Kind and size:** feature, medium; **choice open**
- **Seen:** tools/harness-compiler/src/templates/hosts/claude-code.ts:15-16: "For security review use `security-review` when available; otherwise ask the reviewer to check the scoped diff for exploitable vulnerabilities". plugins/flows/skills/review-code/references/lenses.md:68-70 (security brief) points only at that wording. plugins/flows/skills/review-code/references/harden-all.md:9-10 excludes the mode: "none of its audits or reviews (unit, diff, six-phase)". The mode is in the pack: plugins/flows/packs/security-audit/skills/security-audit/DIFF-REVIEW.md and diff-review/instructions.host.md; `git grep` finds no reference to them outside the pack.
- **Files:** `plugins/flows/skills/review-code/references/lenses.md`, `tools/harness-compiler/src/templates/hosts/claude-code.ts`, `plugins/flows/skills/review-code/SKILL.md`, `docs/components/flows.md`, `docs/components/packs.md`
- **Note:** Open choice: use the pack's diff review only as the fallback where the host has no security review (Codex, opencode, Antigravity), or also in place of Claude Code's built-in `security-review`. The sync keeps only text and JSON, so the mode's scripts (build-packet.cjs, gate.cjs) are not vendored; DIFF-REVIEW.md:173 allows a host to read `diff-review/instructions.host.md` directly. The pack's SKILL.md:53 demands its gate script, so an `<!-- overrides ... -->` marker is likely needed (checkOverrides fails the weekly sync when the quoted sentence changes). Run `npm run scan-skills` after the change.

## 24. hr-2b

- **What:** The security pack reads a repository's own threat model file (who can attack, what must hold, which defects are wanted). /review-code passes it neither to the security lens nor to the hunters and verifiers of the hardening pass.
- **Source:** `docs/history.md`
- **Kind and size:** wording, small
- **Seen:** plugins/flows/skills/review-code/references/harden-all.md:14-20 gives each hunter only the domain file's sections and each verifier the candidate-verifier prompt; `grep -i threat plugins/flows/skills/review-code/references/*.md` finds nothing. The pack defines the file and its known paths in plugins/flows/packs/security-audit/skills/security-audit/THREAT-MODEL.md:1-11 and the optional context file in SKILL.md:258 (`.security-audit/context.md`).
- **Files:** `plugins/flows/skills/review-code/references/harden-all.md`, `plugins/flows/skills/review-code/references/lenses.md`, `docs/components/flows.md`
- **Note:** The pack's lookup of the file lives in a script that is not vendored (build-packet.cjs `findThreatModelPath`), so the wording has to name the paths itself (THREAT-MODEL.md at the root, docs/threat-model.md, docs/security/threat-model.md, .security/threat-model.md). Under `pr` the file must be read from the base, not from the pull request. This repository has no threat model file of its own; writing one would be a separate item. Fits together with hr-2a.

## 25. hr-3a

- **What:** When /review-code fixes several findings in parallel worktrees and a fixer's patch does not apply to the main tree, the text only says the fix goes back to its fixer. It does not say what the fixer gets for the retry (the main tree's current state as a new base).
- **Source:** `docs/history.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/review-code/references/fix.md:25-26: "An apply that fails sends the fix back to its fixer." Nothing follows about a new snapshot or base. The parked wish in git: `git show 0153fb64:docs/features/review-code-tests-verifier-worktrees/flow.md` line 157.
- **Files:** `plugins/flows/skills/review-code/references/fix.md`
- **Note:** The natural rule: take a new snapshot of the coordinating tree (fix.md:20-21 already describes snapshots with uncommitted and untracked files), write its id on the `Fix <n>` line and hand it to the fixer as the new base. Do together with hr-3b: same paragraph.

## 26. hr-3b

- **What:** A fixer in a fresh worktree must commit its fix, but a repository's commit hook can refuse the first commit there because the worktree is not set up (in this repository: until `npm ci` and `nix develop` ran). /review-code does not say what the fixer does then.
- **Source:** `docs/history.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/review-code/references/fix.md:18-26 tells the fixer to commit "its fix as one commit" and has no word on hooks or worktree setup; `grep -i hook` over `plugins/flows/steps/*.toml`, `plugins/flows/references/*.md` and the review-code skill finds only start.toml:12 (unrelated). AGENTS.md shows the case is real here: "Run it once in a new worktree, where a commit fails without it".
- **Files:** `plugins/flows/skills/review-code/references/fix.md`
- **Note:** The source marked it "unchecked": nobody saw it fail in a real parallel fix. Options to word: set the worktree up by the repository's instruction files first, or return the diff uncommitted when the hook still refuses; never `--no-verify` without the user. Check that the rule matches steps/worktree.toml (superpowers `using-git-worktrees` runs the project setup for the run's own worktree, not for fixers' worktrees).

## 27. hr-4

- **What:** When /review-code reviews someone's pull request, the naming reviewers read the glossary from the target branch, but the agent that verifies the findings is not told to. It reads files at the pull request's head, so a pull request that edits the glossary can make its own naming findings disappear.
- **Source:** `docs/history.md`
- **Kind and size:** wording, tiny
- **Seen:** plugins/flows/skills/review-code/references/lenses.md:80-81: "Under `pr`, the glossary and the conventions are read from the base" (naming lenses only). plugins/flows/skills/review-code/references/pr.md:7-8: every agent "reads code only with `git show <head sha>:<path>`"; pr.md:33-35 (Phase 4) says only "The verifier gets no decision records." SKILL.md:114-115 gives the verifier naming.md but no base rule.
- **Files:** `plugins/flows/skills/review-code/references/pr.md`
- **Note:** One sentence under pr.md's "Phase 4: Verify": glossary citations (GLOSSARY.md or the file GLOSSARY-MAP.md points at) are read with `git show <base sha>:<path>`, as pr.md:26 already rules for the standards.
