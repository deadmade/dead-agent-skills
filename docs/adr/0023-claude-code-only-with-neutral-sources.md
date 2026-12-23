# Claude Code only, with sources that stay neutral

Amended by [ADR 0027](0027-a-second-package-for-other-harnesses.md): Claude Code is no longer the only harness, and a
Codex install from 0.6 can move to the new package. One added from GitHub updates to it; one made by the 0.6 installer
stays on its last version until it is moved by hand, as the README says.

Until 0.6 the build also made Codex packages, and the installer set Codex up. Only Claude Code was used, so both are gone:
about 2,800 lines, a second set of wording for every conductor, and an install step tested only against a stand-in. The
user wants to be able to add a second harness one day but doesn't know when, or whether with the same technique. So the
plugin sources keep naming no harness, a check enforces it, and the wording one harness needs stays in one place in the
build.

The last commit with Codex support is `64443b60c2ca1506222fa2ebe1859c1ea8785d87`, tagged v0.6.96.

## Considered options

- **Keep building for both.** Rejected: upkeep for something nobody runs, in a technique the user isn't sure about.
- **Claude Code's own format throughout, without a build step for wording.** Rejected: it would save about 1,200 more
  lines, but a second harness would then mean rewriting every conductor.

## Consequences

- The neutral format has one reader, so it shows that the sources are clean, not that a second harness would work.
- Codex installs made by 0.6 stay on their last version until they are removed by hand.
