# /tidy's checks for instruction files and docs

/tidy's steps 2, 3 and 7 point here. The instruction audit and the docs agent only propose; whether an edit is applied
is decided by /tidy, with these checks.

## Scope list

The instruction audit covers these files of the checkout, and nothing else:

- `CLAUDE.md`, `CLAUDE.local.md` and `AGENTS.md`, in any folder of the checkout;
- the rules, skills, commands, agents and output styles under any `.claude/` folder of the checkout
  (`.claude/rules/`, `.claude/skills/`, `.claude/commands/`, `.claude/agents/`, `.claude/output-styles/`);
- every file one of these imports with an `@path` line.

Nothing in the user's own configuration, in a folder above the checkout or from an installed plugin is in scope.

List them before the audit runs: Glob for each name at every level of the checkout, skipping `.git`, `node_modules`,
`.tidy-backups` and every other worktree `git worktree list` names; add the untracked or ignored files with those names
or in those `.claude/` folders, outside the same skipped folders, that `git status --porcelain --ignored -uall` names;
resolve each `@path` import relative to the file that holds it. An import that leaves the checkout is reported, not
audited. Write the list out as paths relative to the checkout's top folder: it is the audit's scope and the yardstick
for every instruction-file edit. An empty list means nothing in scope.

## The audit's request

What /tidy asks the instruction audit, word for word, with the two placeholders filled in:

> Audit these instruction files and propose changes; apply nothing. Scope directory: `<the checkout's top folder>`.
> Files: `<the written-out list>`. Target model: this session's model. Give each proposed edit as its file, the exact
> old text and the exact new text, with the finding's location, pattern, confidence and action. A finding that needs
> several edits lists them all under that one finding.

## Docs list

From the checkout's top folder: `git ls-files -s -- 'docs/*.md' README.md ':!docs/features/' ':!docs/audits/'`,
leaving out symbolic links (mode `120000`). At most 40 files go to the docs agent, shortest path first; the rest are
reported as "Left unread". A file in a folder named `adr`, `adrs` or `decisions` is an ADR: read, but its claims are
only reported. An empty list means nothing in scope, and the docs agent isn't started.

## Instruction-file proposals

- Each high- or medium-confidence finding that edits text becomes one `fix` proposal holding all of its edits. Its
  fields: each edit's file, exact old text and exact new text, and the finding's location, pattern and confidence;
  the quoted old text is its evidence. The proposal is checked, asked about and applied whole: if any of its edits
  fails a check, none is applied.
- An edit removes text with empty new text, and adds text anchored on a quoted line: the old text is that line, the
  new text the line plus the addition.
- `move`, `replace-with-API-feature` and `flag` findings, and low-confidence ones, are report-only.
- A finding with any edit to a file that isn't on the scope list is dropped whole and reported.
- A file on the scope list belongs to the instruction audit only: a proposal from either agent that targets one is
  dropped and reported.

## Docs proposals

- The target is on the docs list and is not an ADR. Its fields are the docs agent's: number, section, action, target,
  old text, new text, evidence and status.
- Before you open the evidence file, its path passes the same character rule and `test -L` walk as a target (**Paths and
  old text**); otherwise drop the proposal. The evidence quotes the doc's line and a code line in a file `git ls-files`
  tracks; confirm both quotes. Drop a proposal whose evidence names a `.env`, settings, credential, private-key or MCP
  configuration file, or a path outside the checkout.
- A `to verify` claim that something is absent: search for it with your own search tool, never a shell command, leaving
  `.tidy-backups/` out. Drop the proposal if the search finds it.

## Paths and old text, for both

- Write each `\` in a path as `/` first.
- A target path is relative to the checkout's top folder, with no `:`, no control character, no empty, `.`, `..` or
  `~` part, and no part ending in a dot or a space, and isn't under `docs/features/`. It must also pass step 3's
  `git ls-files` character rule; drop any other path.
- From the checkout's top folder, run `test -L '<path>'` on each folder down to the file and on the file itself. A
  symbolic link, or a `test -L` that errors, drops the proposal.
- Each old text must occur exactly once in its file, and two edits of one proposal in the same file must not overlap.
  Twice or not at all drops the proposal; never apply it to the first copy.
