# Stop table

What the supervisor does when a worker stops: `fixed` gives the rule as the answer, `check` answers only when the rule
holds, and `user` asks the user. A stop that isn't listed, is listed twice or can't be read is the user's. Only the
user changes a line.

| stop                             | answer | rule                                                                                                                                          |
| -------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| start/which-run                  | user   |                                                                                                                                               |
| start/missing-input              | user   |                                                                                                                                               |
| start/cannot-continue            | user   |                                                                                                                                               |
| start/base-moved                 | fixed  | rebase while the branch was never pushed, merge once it was                                                                                   |
| worktree/consent                 | fixed  | yes                                                                                                                                           |
| worktree/diverged                | user   |                                                                                                                                               |
| worktree/file-move               | user   |                                                                                                                                               |
| worktree/newer-code              | user   |                                                                                                                                               |
| worktree/red-baseline            | user   |                                                                                                                                               |
| deviations/interface             | user   |                                                                                                                                               |
| deviations/library               | user   |                                                                                                                                               |
| deviations/data-flow             | user   |                                                                                                                                               |
| deviations/adds                  | user   |                                                                                                                                               |
| deviations/other-plan-change     | user   |                                                                                                                                               |
| deviations/file                  | check  | the task's Does line needs the file, and what users get stays the same                                                                        |
| deviations/test-seam             | check  | the test goes through a public boundary and tests what the task delivers                                                                      |
| execute/irreversible-or-security | user   |                                                                                                                                               |
| execute/blocked                  | user   |                                                                                                                                               |
| run-rules/many-agents            | user   |                                                                                                                                               |
| review-code/base-check           | user   |                                                                                                                                               |
| review-code/red-check            | user   |                                                                                                                                               |
| review-code/intent               | user   |                                                                                                                                               |
| review-code/extra-passes         | fixed  | none                                                                                                                                          |
| review-code/findings             | check  | fix each finding you can confirm in the code, except one marked `Older than the change:`; the rest go into the pull request                   |
| review-code/second-failed-fix    | user   |                                                                                                                                               |
| review-code/fix-offer            | user   |                                                                                                                                               |
| decide/decisions                 | fixed  | confirm all, and list them in the pull request                                                                                                |
| decide/parking-lot               | fixed  | a follow-up, never do now                                                                                                                     |
| decide/skipped-check             | user   |                                                                                                                                               |
| decide/commits                   | check  | only this run's files, the last checks are green, no secret or local path, each message is true to its diff                                   |
| close/menu                       | fixed  | push and pull request; the supervisor runs both                                                                                               |
| close/conflict                   | user   |                                                                                                                                               |
| close/pr-text                    | check  | true to the diff, no local path                                                                                                               |
| close/closing-commit             | fixed  | yes                                                                                                                                           |
| close/red-check                  | check  | one rerun for a test known to be flaky, or one fix; after that the user                                                                       |
| close/worktree-removal           | user   |                                                                                                                                               |
| research-feature/framing         | user   |                                                                                                                                               |
| research-feature/options         | user   |                                                                                                                                               |
| research-feature/gate-1          | user   |                                                                                                                                               |
| research-feature/parking-lot     | user   |                                                                                                                                               |
| research-feature/commit          | user   |                                                                                                                                               |
| research-feature/next            | fixed  | on to /design-feature when the task was to build something, else end                                                                          |
| design-feature/questions         | user   |                                                                                                                                               |
| design-feature/approach          | user   |                                                                                                                                               |
| design-feature/grill             | user   |                                                                                                                                               |
| design-feature/spike             | user   |                                                                                                                                               |
| design-feature/leave-flow        | fixed  | no                                                                                                                                            |
| design-feature/offers            | fixed  | no                                                                                                                                            |
| design-feature/gate-1            | user   |                                                                                                                                               |
| design-feature/findings          | check  | the finding corrects a fact about the code, and what users get stays the same                                                                 |
| design-feature/gate-2            | check  | every requirement has a task, every task has a check, nothing is outside the spec, no blocking finding is open; the method is subagent-driven |
| implement/input                  | user   |                                                                                                                                               |
| implement/gap                    | user   |                                                                                                                                               |
| implement/gate-1                 | check  | the ticket or plan is the one the user named, unchanged, and its files fit it; a plan's method is subagent-driven                             |
| implement/missing-method         | user   |                                                                                                                                               |
| fix/no-reproduction              | user   |                                                                                                                                               |
| fix/gate-1                       | check  | a failing run shows the cause, the fix is the smallest one, and the options don't differ in what users see                                    |
| fix/test-substitute              | user   |                                                                                                                                               |
| fix/second-failed-proof          | user   |                                                                                                                                               |
| refactor/red-suite               | user   |                                                                                                                                               |
| refactor/shape                   | user   |                                                                                                                                               |
| refactor/findings                | user   |                                                                                                                                               |
| refactor/gate-1                  | check  | behaviour stays the same, every task has a check, the plan is no larger than the task asked for; the method is subagent-driven                |
| refactor/test-edit               | user   |                                                                                                                                               |
| upgrade/bump-list                | check  | exactly the packages the user named                                                                                                           |
| upgrade/gate-1                   | user   |                                                                                                                                               |
| upgrade/failed-install           | user   |                                                                                                                                               |
| factory/overlap                  | user   |                                                                                                                                               |
| factory/rules                    | user   |                                                                                                                                               |
