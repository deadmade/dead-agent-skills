---
name: upgrade
description: 'Upgrade dependencies safely: one package, a list, or everything outdated. Read each changelog and migration guide, map what the breaking changes hit, approve one task or a plan, bump on a branch, fix and test in batches, then /review-code and /learn. Resumable. Use for /upgrade [package[@version] …, or outdated]; no argument resumes.'
disable-model-invocation: true
argument-hint: '<package>[@version] …, or outdated'
uses: pstack-picks:blast-radius, superpowers:test-driven-development
template: references/build-template.md
---

# upgrade

[step: phases]

## Rules for the whole run

[step: host]

[step: run-rules]

**A missing piece:**

[step: missing-piece]

## Start or resume

`flow: upgrade`, template: [build-template.md](../../references/build-template.md). A package named `outdated` is
given as `outdated@<version>`. The slug is `upgrade-<package>`, or `upgrade-<YYYY-MM-DD>` for a list or `outdated`.

[step: state]

[step: start]

## Phase 1: Research

<!-- runs: each manifest's outdated command, the changelogs and migration guides, the new API's docs · output: the confirmed bump list, breaking changes -->

**The bump list.** Each package's current version comes from its manifest and lockfile, the target from the input,
else the latest stable release. `outdated` means each manifest's own outdated command (`npm outdated`,
`cargo outdated`, `dotnet list package --outdated`, …), not flake inputs, SHA-pinned Actions or vendored packs. An
area is one manifest with its lockfile; in a monorepo each manifest is its own area. A 0.x minor (0.3 → 0.4) is
breaking under semver, so it is marked a major. Show the list (package, area, from → to, majors marked) and have the
user confirm it in one line before any changelog is read; write the confirmed list under **Request**, below the
user's words.

**The changelogs.** Patch and minor bumps are read as one group: the release notes for every version in between,
for breaking changes, deprecations and changed defaults. A bump whose release notes call it breaking is marked a
major in the bump list from then on, and takes the plan path. Each major gets its own read: the release notes for
every version in between (the changelog, GitHub releases, the migration guide) and the new API's
docs, with {{web-fetch}}. List under **Findings** each breaking change, deprecation and changed default, with its
source link.

## Phase 2: Impact

<!-- runs: grep, pstack `blast-radius` and `how`, superpowers `writing-plans` (a plan) · output: the break map, one task or a plan -->

Grep every import and call of each package with a finding; run pstack `blast-radius` on the busiest ones. Ground the
code they hit:

[step: ground-code]

Under **Findings**, map each finding to the `file:line`s it hits, or "not used here". Check each dependency's own new
requirements (runtime version, peer dependencies, licence change).

The one task and the plan below are both written under the paragraph **Before you write** in
`<flow-root>/references/planning.md`. Read that paragraph now; the one task needs nothing else from the file.

**One task**, when the list holds only patch and minor bumps, all in one area. The task is the bump list
under **Request**; its **Files** list is that area's manifest and lockfile, every file the break map says a change hits,
and the test files those hits need, written under **Grounding**. The gate shows the bump list, the break map and the
**Files** list, as `- Gate 1, upgrade approved: <date>`.

**A plan**, for any major and for bumps in several areas. The patch and minor bumps are one task together; each major
gets its own. The bump task's check, its test command, is the package manager's install or restore (the lockfile
updated, the restore clean), never the suite, which a breaking bump leaves red; when it is the plan's last task (no
hit to fix), its check also runs the full suite. Each later task fixes one batch (a project or a folder) and its check
is that batch's build and tests; the last task runs the full suite. Where the ecosystem allows a version
per project, a batch bumps its own manifest with its fixes, and that major gets no bump task of its own; where it
doesn't (one central version or lockfile), the plan says that the intermediate batches are checked by building that
batch only. **Global Constraints** also get: "A failed install or restore stops the task: report `NEEDS_CONTEXT` with
the package manager's error."

**On the plan path only:** Read `<flow-root>/references/planning.md` now, also if you read it earlier in this run.
Only it has the four lines every task gets, the **Test seams** list and how glance checks the plan.

On both paths, deprecated calls are replaced only where the plan or the gate's one task says so.

**Gate 1:** the break map, the one task or the plan (glance's block, its **Test seams**, each task's **Files** list),
the new requirements, and your recommendation: the targets as listed, or stop a package at an earlier version.

[step: gate]

## Phase 3: Bump

<!-- runs: the package manager, then this session (one task) or superpowers `subagent-driven-development` or `executing-plans` (a plan) · output: updated manifests and lockfiles, code, tests -->

[step: worktree]

Read `<flow-root>/references/building.md` now, also if you read it earlier in this run. Only it has
the builder brief, the list of deviations and the files check.

**A failed install or restore,** on either path: stop with the error, its cause and the options (an earlier target, the
peer, retry later). Nothing after it runs until the user picks one.

**The one task:**

[step: one-task]

In this order, the fixes by superpowers `test-driven-development`:

1. **The bump**, with each manifest's own package manager, so its lockfile follows; then the install or restore.
2. **Each hit** the break map lists: where no test covers the changed behaviour, write one that fails on the old
   usage first, then fix the usage.
3. **The full suite.**

### A plan

**On the plan path only:** Read `<flow-root>/references/executing.md` now, also if you read it earlier in this run.
Only it has how the picked execution skill is run, where it stops and what a BLOCKED task needs.

## Phase 4: Finish

<!-- runs: `/review-code`, `/learn` · output: walkthrough, review, lessons, branch handled -->

/review-code's intent also gets the confirmed bump list under **Request** and the break map under **Findings**. The
Walkthrough's goals are the breaking changes that hit, one row each; when none does, the bump list is its one row.

Read `<flow-root>/references/finishing.md` now, also if you read it earlier in this run. Only it has
what the review agent gets and returns, who fixes its findings and what is recorded of it.

**Once /learn is done:** Read `<flow-root>/references/deciding.md` now, also if you read it earlier in this run.
Only it has the verdict table, the **Run verdict** line and the closing commit.
