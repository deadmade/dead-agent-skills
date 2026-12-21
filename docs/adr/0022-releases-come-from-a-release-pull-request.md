# Releases come from a release pull request

Every merge used to release a patch on its own, with the version stamped on a commit beside `main`. Versions said
nothing about what changed, `main` never showed the real one, and a release that failed in its tests blocked every later
one unseen. Now release-please keeps one pull request open with the next version and its notes, both read from the types in
the merged titles, and merging it releases. While we are on 0.x a breaking change and a feature both raise the middle
number; 1.0.0 is chosen by hand. The release stays a draft until the installer and the binaries are attached, so a failed
build never reaches a machine.

## Considered options

- **Every merge releases a patch** (what we did until 0.6). Dropped: see above.
- **Every merge releases, with a script of our own or git-cliff choosing the number.** Rejected: the same machinery and
  blind spots, kept up by us.
- **semantic-release.** Rejected: it doesn't support 0.x.
- **An access token, so that the release pull request merges itself.** Rejected for now: one more secret to renew, to save
  one click.
- **A ready-made action for the title check**, such as `amannn/action-semantic-pull-request`. Rejected: the check is one
  pattern, and an outside action is one more thing to pin and trust.
- **Override texts in pull request bodies**, which release-please reads by default. Turned off: the title alone decides
  the version, and that is what the check looks at.

## Consequences

- A merge reaches the machines only with the next release.
- Checks on the release pull request wait for a click on "Approve workflows to run", because GitHub starts none by itself
  for pull requests opened with the workflow's own token.
- A title without a type would be left out of the version and the notes, so a check refuses it, and pull requests merge
  by squash with their title as the message.
- The tags up to the last 0.6 release sit beside `main`, so the first release names its starting commit in the config.
