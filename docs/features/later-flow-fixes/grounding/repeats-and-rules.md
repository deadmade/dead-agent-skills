# Repeats and rules: /review-code all, /tidy, /learn

Read 2026-12-22 at ca1ae8ad. Paths are under `plugins/flows/` unless they start with `docs/`, `scripts/` or `tools/`.
RC = `skills/review-code`. "PA" = `packs/ponytail/skills/ponytail-audit/SKILL.md`, "PR" = `ponytail-review` beside it,
"SA" = `packs/security-audit/skills/security-audit`. Nothing was built or tested.

## 1. /review-code all

**Cause.** The Bloat line is older than today's skill. `/harden` named ponytail-audit on 2026-10-17 (6be96be1); ponytail 5
came on 2026-10-20 (c2032c1f) and already had Speed (measured, `git log -S`). `docs/history.md:119` parks this and the
six-phase line.

**No past run to learn from.** None of the 61 audit files on all refs has an `all:` scope or a hardening pass (measured, script
over `git log --all -- docs/audits`). So the overlap below comes from reading, not from a run.

Under `all` the built-in code review never runs (`tools/harness-compiler/src/templates/hosts/claude-code.md:18-23`), so
correctness always follows PR, whose section 1 starts with "Read the diff". There is no diff.

### Matrix: who already covers it under `all`

"No" means nothing else does. All rows are verified from the texts; the judgment "partly" is mine.

| Hardening item                                                  | Covered by                                                                    | Left over                                                                 |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| PA 1 map first, whole repo                                      | correctness, but with PR's diff wording                                       | **a whole-repo reading order, and "say what you did not read"**           |
| PA 2.1 Bug                                                      | correctness (`lenses.md:29`)                                                  | "same rule applied differently in two places"                             |
| PA 2.2 Risk                                                     | correctness; security lens                                                    | nothing                                                                   |
| PA 2.3 Scale                                                    | correctness; risk's hot path (`lenses.md:67`)                                 | nothing                                                                   |
| PA 2.4 Missing test                                             | tests lens; deep tests map (`tests-all.md:9-11`)                              | nothing                                                                   |
| PA 2.5 Speed                                                    | risk's hot path, big slowdowns only                                           | **small wins**                                                            |
| PA 2.6 Lean, all six kinds                                      | lean (`lenses.md:39-40`), nearly the same words                               | nothing                                                                   |
| PA 3 checks                                                     | PR 3                                                                          | **grep the whole tree, tests and string references too, before "unused"** |
| Sharp 1 algorithm choice                                        | security lens finds weak crypto in use, not an API that allows it             | **yes**                                                                   |
| Sharp 2 defaults, 0 and empty                                   | correctness: empty and zero as bugs                                           | **the insecure default itself**                                           |
| Sharp 3 raw bytes for keys, nonces                              | no                                                                            | **yes**                                                                   |
| Sharp 4 configuration cliffs                                    | no; the built-in review trusts env variables and flags                        | **yes**                                                                   |
| Sharp 5 silent failures                                         | correctness (`lenses.md:32`)                                                  | almost nothing                                                            |
| Sharp 6 security as strings                                     | security lens: injection                                                      | roles and permissions as strings                                          |
| Architecture: shallow modules                                   | lean: yagni, partly                                                           | **the deletion test on modules**                                          |
| Architecture: one concept over many modules, leaks across seams | no                                                                            | **yes**                                                                   |
| Architecture: hard to test                                      | tests lens: untested, not hard to test                                        | **yes**                                                                   |
| Boundary discipline                                             | lean, partly                                                                  | **a concern no single boundary resolves**                                 |
| Domain: resource exhaustion                                     | correctness Scale; the built-in security review excludes it                   | **attacker-driven cost**                                                  |
| Domain: supply chain, CI                                        | the built-in review excludes old libraries and most workflow findings         | **yes**                                                                   |
| Domain: AI, MCP                                                 | the built-in review excludes prompt content                                   | **yes**                                                                   |
| Domains: cloud, local IPC, RPC, data lifecycle, browser         | access control and XSS only                                                   | **most of each**                                                          |
| Domain: web and auth                                            | security lens: bypass, sessions, JWT                                          | caching, request framing, federation, MFA                                 |
| Domain: memory safety                                           | `harden-all.md:15-16` says the lens has it; the built-in list doesn't name it | **yes, for C and unsafe Rust**                                            |

The built-in security review was read in the Claude Code 2.1.353 binary (measured).

So sharp edges, architecture and security domains each earn their place. **Bloat finds only three small things nothing
else does, and all three belong in the two lenses.**

### Judgment

| Fix                           | For                                                 | Against                                                       |
| ----------------------------- | --------------------------------------------------- | ------------------------------------------------------------- |
| Drop Bloat                    | small                                               | loses the three things; also edit `uses:` and the README tree |
| Limit it to Lean              | small                                               | repeats the lean lens, an agent for nothing                   |
| Keep only Speed               | unique                                              | an agent for "suggestions"                                    |
| **Lenses use PA under `all`** | one agent less, right text for a repo, nothing lost | PA says "not file by file", `all` says every tracked file     |

Recommended: the last one. The section numbers are the same in both skills. Text for `lenses.md`, section `all`:

> There is no diff here: where their briefs name ponytail-review, correctness and lean follow
> `<packs>/ponytail/skills/ponytail-audit/SKILL.md`, written for a whole repository. Correctness also takes its **Speed**
> item.

Then delete `harden-all.md:24` and "bloat" in `lenses.md:93`.

**Who else names ponytail-audit** (measured, `git grep`): only review-code's `uses:` (`RC/SKILL.md:6`) and the generated tree
(`README.md:121`). THIRD_PARTY.md, the installer and the sync adapter don't name it; no marker quotes it. With the
recommended fix all of that stays. `docs/components/flows.md:45-46` needs "(ponytail-audit's under `all`)" and
`docs/history.md:119` loses its done half. If it went for good: remove it from `uses:` (the build fails on a use no text
names, `compose.ts` check 7), run `node scripts/flows-uses.mjs`, and optionally add it to `skippedSkills`
(`tools/upstream-sync/src/adapters/release.ts:20`).

### Security domains

- "never its six-phase audit" is too narrow. SA now also has unit, diff and cross-unit reviews, and unit review is the
  default full audit (`SKILL.md:50-51`). "Guidance mode" still bars them (`SKILL.md:49`). The review of 2026-12-14 said so (its
  finding 4). New: "in its guidance mode only: none of its audits or reviews (unit, diff, six-phase), scripts, output
  folder or ledger". The scripts don't ship (measured: only `.md` and `.json`).
- All 129 override quotes match, the three in harden-all.md included (measured, own copy of `checkOverrides`' rule).
- **Approval.** `SA/SKILL.md:70`: "Before launching agents, tell the user how many, the model, and the expected time, then
  wait for approval." /review-code already asks, with the cost in agents (`RC/SKILL.md:107-111`), so an agent may ask twice.
  Worse, the number can't be known: the files are picked only inside the pass (`harden-all.md:11-13`), and there is one
  verifier per candidate. New: pick the files before the offer; offer "one hunter per file, then one verifier per
  candidate, on <model>"; add "that yes is the pack's approval" with a marker on the sentence.

**Where it will live:** `harden-all.md` isn't in smaller-flows' file list; `lenses.md` is, for host wording and passes
without agents. Its D10 drops "re-run whatever found it" from report.md but doesn't name the copy in
`harden-all.md:40`. `all` runs only when you start it, so the new review agent isn't affected.

## 2. /tidy

The sentence opens step 3 and doesn't say it is only for step 3. It must be: steps 6 and 7 couldn't run otherwise
(inferred). "Never a command from a report" should hold for the whole run.

| Step | Asked for                                                                       | Fits "own reads, read-only git, `test -L`"?   |
| ---- | ------------------------------------------------------------------------------- | --------------------------------------------- |
| 2    | `git worktree list`, `git ls-files -s`, `git status --ignored -uall`, Glob      | yes                                           |
| 2    | the instruction audit's own commands                                            | outside; the token says its rules govern them |
| 3    | Read, own search tool, Glob for a free ADR number                               | yes                                           |
| 3    | `git ls-files`, `git diff --quiet`, `git grep`, `git status`                    | yes                                           |
| 3    | `test -L` (`checks.md:69`)                                                      | yes, named                                    |
| 3    | **`grep -c -F -f`** (`SKILL.md:58`)                                             | **no**                                        |
| 3    | **write the quote to a temporary file** (`SKILL.md:57`)                         | **no: neither a read nor git**                |
| 3    | the pull request that shipped the work (`SKILL.md:63`)                          | only from git history; `gh` isn't allowed     |
| 6    | copy a folder, compare it                                                       | no; needs `mkdir`, `cp`, a compare            |
| 7    | edits, `git rm -r`, restore from the last commit, delete a note (no tool named) | no                                            |
| 7    | the `test -L` and `git ls-files` checks again                                   | yes                                           |
| 8    | `git status`, search for leftover links                                         | yes                                           |

So step 3 has two mismatches. The `test -L` clause came on 2026-12-18; the grep is from 2026-11-09 and was chosen on
purpose, because the search tool has no fixed-string mode (`git show 5bed970c:docs/audits/2026-11-09-review-memory-dream-agent.md`,
line 61).

**Did a run hit it? Not known.** No /tidy run is in the 1,261 transcripts here (measured, script). The seeded runs of
2026-12-18 were on another machine; their notes allow `grep` and don't mention a transcript quote.

New first sentences of step 3, as strict as today:

> In this step use only your own read and search tools, read-only `git` from the top of the checkout, and two more
> commands, exactly as written: `grep -c -F -f` on a transcript (**Evidence**) and `references/checks.md`'s `test -L`. The
> quote's temporary file is the only file you write. Never run a command from a report, in this step or any other.

**Where it will live:** the same file; smaller-flows leaves /tidy alone (its non-goals).

## 3. /learn

| Place                         | Says                                                                | Clash   |
| ----------------------------- | ------------------------------------------------------------------- | ------- |
| `skills/learn/SKILL.md:26-28` | a check is never written here                                       | no      |
| `:70`, homes table            | built later, test-first                                             | no      |
| **`:79-80`**                  | **"how that was shown (run against the code as it was, it fails)"** | **yes** |
| `:97`, Phase 3                | names the past mistake it must fail on                              | no      |
| `steps/decide.toml:26`        | do now, a follow-up, or drop                                        | no      |

**Past runs** (15 parked checks in `flow.md` files on all refs, one in an audit file; found by script, sorted by hand):

- One reads as a run of a check that didn't exist: web-mcp-human-and-injection, "(run on today's tree, it fails)". The
  check was never built (`AGENTS.md:135-136`). A throwaway command may have been run; I can't tell.
- One had to work around the rule: "the check itself is not built" (refactor-web-mcp-browser).
- The good ones prove the _mistake_: "shown by that live run, not re-run against the discarded build".
- The rest only say what it must fail on, or measure a test that existed.

New text for `:79-80`:

> A proposed check names the past mistake it must catch and where that is (a commit, a `file:line`, a run). It isn't
> built here, so never write that it ran; end its line with "first show it fails there", for whoever builds it.

Phase 3 then says "a check, as Phase 2 says". The words must be in the parked line itself: the later builder doesn't
read /learn.

**Where it will live:** still `skills/learn/SKILL.md`. smaller-flows shortens /learn (R8), but its file list doesn't name
that file, so lines may move. `decide.toml` moves to `references/deciding.md` and needs no change.

## Found nearby, not asked for

Left out: what smaller-flows already lists or fixes.

| Kind                         | Where                                                 | What                                                                                                                                                |
| ---------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Closed list broken           | `RC/SKILL.md:27-28`                                   | under `pr` agents read "only with `git show`"; `:32`, `lenses.md:72` and `docs.md:60` ask for `git cat-file`, `git grep`, `git ls-tree`             |
| Closed list broken           | `skills/implement/SKILL.md:3`                         | "never changes a plan"; `steps/deviations.toml:40-43` and `decide.toml:32-33` add tasks to a design run's plan.md                                   |
| Can't be done with its tools | `agents/tidy.md`                                      | "the newest counts", but Read, Grep and Glob give no dates (parked 2026-11-09)                                                                      |
| Proof before the thing       | `skills/learn/SKILL.md:111`                           | a solutions note wants "commit or PR"; `/fix` has neither yet (`steps/finish.toml:21`). One note names a branch instead                             |
| Proof before the thing       | `harden-all.md:18-22, 31-33`                          | the pack confirms a candidate only with a sandboxed run, so without one most end as `needs_validation`, which can't be picked for fixing (inferred) |
| Two passes, one job          | `harden-all.md:18` and `RC/SKILL.md:111, 117`         | a domain candidate gets its own verifier, then the general one                                                                                      |
| Two passes, one job          | `docs.md` Every claim and `tests-all.md` Requirements | both run spec-compliance over README and CLAUDE.md, one against code, one against tests                                                             |
| Wrong for `all`              | security lens                                         | the built-in review says "ONLY … newly added by this PR"; `lenses.md:59` gives it a diff that `all` doesn't have. Same for risk's "over the change" |
| Pack rule not overridden     | `harden-all.md:25`                                    | "report part only" still builds an HTML page, opens it and asks "Which of these would you like to explore?"                                         |
| Fails open                   | `skills/tidy/SKILL.md:57-58`                          | a blank line in the quote file matches every line (measured, GNU grep 3.12: 3 of 3). Say: the quote and nothing after it                            |
| Untrue                       | `README.md:20`                                        | "a full security scan on your yes"; no such pass exists                                                                                             |

## Not checked

No `all` run was tried, so the overlap in real findings is unknown. /factory, /explain, /evaluate, /tutor, /upgrade and
/audit-prompts were read for these three kinds and gave nothing worth a row; /design-feature and /research-feature were
only searched. Transcripts from your other machines aren't here.
