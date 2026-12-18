# Prior art: adapting superpowers v7.1.0 downstream

Source check (fresh agent, 2026-12-18): 30 confirmed / 4 not supported (corrected below) / 0 couldn't open.
The a–d wording and the closing-sections fix subagent, listed as gaps, were verified in the vendored tree instead:
`finishing-a-development-branch/SKILL.md:239-242`, `subagent-driven-development/references/final-review.md:11`.

Gaps:
- I did not open individual commit pages or the SKILL.md diffs. Links go to PRs, issues and the release notes. I could not confirm from a source that the "closing sections" check dispatches a fix subagent. The sources only say the executor reads and runs those checks before final review.
- No search for comparables beyond Kustomize and Debian was run. I found no project that layers a marker-checked override over a vendored prompt pack. Closest matches are config-patch systems, not prompt systems.
- I did not open the v7.1.0 tree to confirm the exact "a-d" wording; only the PR commit log was read.

## 1. Why upstream added each behaviour

Release notes: [v7.1.0 section](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/RELEASE-NOTES.md). Main PRs: [#2744](https://github.com/obra/superpowers/pull/2744) (SDD helpers) and [#2736](https://github.com/obra/superpowers/pull/2736) (worktrees, finishing, deferred findings).

1. **Plan header in every brief.** Issue [#2493](https://github.com/obra/superpowers/issues/2493): writing-plans says "Every task's requirements implicitly include" Global Constraints, but `task-brief` extracted only the `Task N` block, so an implementer reading only its brief never saw them. #2744 adds the header under a label saying Global Constraints bind the task and the rest is context. It ends the header at its last `---` rule so chunk intros stay out. The implementer prompt now says the same.
2. **Deferred minors into the PR.** Issue [#2253](https://github.com/obra/superpowers/issues/2253): Finish deleted the workspace on the claim "git history is the record", but deferred findings exist only in the ignored ledger and chat. #2736 adds a "Deferred items" paragraph to finishing option 2 and relays them through nested orchestrators. The notes say "Git history alone can't recover them."
3. **Closing sections check.** #2744 commit log: the last-task bound (issue #2406) also drops a closing "Final verification" or "Done criteria" section, and no step told the executor to read one. Final Review now opens by running those checks, and `task-brief` prints that the rest of the plan is in no brief.
4. **New a-d choice.** Issue [#2706](https://github.com/obra/superpowers/issues/2706): in 24 of 24 Cursor runs the agent deleted never-committed files so `git worktree remove` would not refuse. The fix text (from PR #2707, merged via #2736) stops cleanup, lists the files and offers four options. "No answer means option 4", because a skipped question was read as permission. Issue #2207 added ignored files and `.superpowers/` workspaces to the listing. An obra commit in #2736 re-lettered the menu a-d so it is not confused with the integration menu's numbers.
5. **Worktree base fast-forward.** Issue [#2245](https://github.com/obra/superpowers/issues/2245): harness-created worktrees based on `origin/main`, three commits behind local main and missing the feature commit (the issue's words; the "just-committed plan" framing is #2736's commit and the v7.1.0 notes). #2736 records `START_HEAD`, compares after creation, then continues, fast-forwards, or stops and asks on divergence.

Upstream's own precedence rule: [using-superpowers](https://raw.githubusercontent.com/obra/superpowers/522986dabe61efd8bee711a6ffe30df679cf6195/skills/using-superpowers/SKILL.md) says user instructions (CLAUDE.md etc.) "take precedence over skills". That is an upstream-sanctioned override path.

## 2. Comparable layering approaches (fetched)

- **Kustomize [patches](https://kubectl.docs.kubernetes.io/references/kustomize/kustomization/patches/):** an unmodified base plus ordered patches selected by target. A patch can be a strategic merge or a JSON6902 edit.
- **Debian [ManageUpstreamDifferences](https://wiki.debian.org/ManageUpstreamDifferences):** small or temporary changes go in an ordered quilt series (`debian/patches/series`) that is rebased implicitly when upstream changes. Large or permanent changes become a downstream fork. Upstream is asked to fix things where possible.
- **Debian [UpstreamGuide](https://wiki.debian.org/UpstreamGuide):** asks upstreams for hooks (`*.d` config directories, build flags for distro values). Without hooks packagers maintain a downstream fork and "check each new release".

## 3. Approaches per new behaviour

**A. Accept as-is.** Vendor unchanged and add nothing.
- Who: any downstream consuming a pack as a black box. [inferred; ManageUpstreamDifferences says only that "the vast majority of upstream issues can simply be patched"]
- Good at: zero maintenance, syncs cleanly.
- Costs: the behaviour runs inside your conductor unexamined. [inferred]
- Bad fit: where it contradicts downstream state. Examples: deferred items written to a PR body while `flow.md` Parking lot is the source of truth; an a-d prompt where the downstream rule is "never push".

**B. Override with a marker.** Quote the sentence and replace the behaviour in a step; a check fails when upstream rewrites the quote.
- Who: closest analogue is the ordered quilt series. Kustomize `target` selection is a looser version. Neither fails the build when the target text changes the way the quote check does, so no source covers that part. [inferred]
- Good at: surgical change, visible diff, drift is detected rather than silent. [inferred]
- Costs: each upstream rewrite breaks the quote and needs a human. Debian's page says patches should stay small ("a one-line patch ... creates less of a maintenance burden than having to change behaviour throughout your codebase" in UpstreamGuide). [source]
- Bad fit: behaviours spread across several files (for example #2736 touches worktrees, finishing, both executors and claude-code-tools). Many markers approach the "large and permanent" case that Debian says to fork. [source for threshold, inferred for mapping]

**C. Route into downstream state.** Keep the upstream behaviour but redirect its output into `flow.md`.
- Examples: deferred minors go to the Parking lot, with the PR body copied from there; fast-forward decisions are logged under Rulings or Deviations.
- Who: Kustomize-style overlays change where values land without rewriting the base. This is an analogy only. [inferred]
- Good at: one durable record; fits behaviour 2, whose cause (#2253) is a lost ledger.
- Costs: needs a mapping step, and the step text must name upstream's ledger tags (`minor (deferred)`, `Ruling:`), which upstream can rename. [inferred]
- Bad fit: behaviours that mutate the repository or worktree (4, 5), where only the decision can be routed.

**D. Contribute upstream or pin and wait.** Open an issue or PR for a hook or opt-out, or hold the pin.
- Who: Debian, conditionally: "If you have a good relationship with upstream, you might prefer to fix issues there", with patches developed in Debian first. Upstream's own report in #2253 chose this because "a local edit is erased on the next update".
- Good at: ends drift permanently if accepted.
- Costs: v7.0.1 notes say upstream does not accept agent-written PRs fixing someone else's issue unless a maintainer asked, so it must be a human-authored report on the existing issue. [source: [v7.0.1 Contributing](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/RELEASE-NOTES.md)]
- Bad fit: when you need the change this release. [inferred]

## 4. Pitfalls

- Local edits to a vendored pack are erased on update ([#2253](https://github.com/obra/superpowers/issues/2253), reporter's own words).
- Upstream is changing fast in the same files: v7.0.1 moved SDD content into `references/` to stay under a 20,000-byte cap ([notes](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/RELEASE-NOTES.md)), which moves quoted sentences between files. [source for the move; marker impact inferred]
- Behaviours 1-3 fix reported problems: #2493 has reproduction steps, #2253 is an incident account, and behaviour 3 comes from a review finding (F4 in #2744). Overriding them reopens the reported failure unless downstream replaces them. [inferred]
- Debian: keep patches small or temporary, and fork only when they are large and permanent ([ManageUpstreamDifferences](https://wiki.debian.org/ManageUpstreamDifferences)). [source]
