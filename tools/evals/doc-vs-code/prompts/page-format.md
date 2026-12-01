## The page to write

Write it to `evaluation.md` at the repository root, in Markdown.

The first line is `# <title of the checked document>: <verdict>`. The verdict is exactly one of these four forms, the
first that applies:

1. `Diverges in <N> of <M>`: at least one row diverges (N rows diverge, out of M rows).
2. `Can't tell`: nothing was checked, or more than half the rows are can't tell.
3. `Holds; the document is out of date in <N> places`: at least one row is doc stale.
4. `Holds`: otherwise.

When any requirement you listed is not checked, a Holds verdict ends with `; <K> of <L> requirements not checked` (K not
checked, L listed).

Then one table, one row per requirement, with exactly this header:

| ID  | Requirement (quote) | State | Evidence (file:line) | Why |
| --- | ------------------- | ----- | -------------------- | --- |

- ID: `REQ-01`, `REQ-02` and so on.
- Requirement (quote): the whole sentence or table cell from the document, verbatim. Write any `|` inside a cell as
  `\|`.
- State: exactly one of these four.
  - `agrees`: the code does what the document says, or more.
  - `diverges`: the code does part of it, something else, or nothing.
  - `doc stale`: the code differs, and evidence dated after the document shows the change was chosen on purpose.
  - `can't tell`: the document's words can't be checked against code, or the evidence doesn't settle it.
- Doc stale needs evidence dated after the document's own date: a commit that changed the behaviour, or a test added or
  changed to pin it, with its date from `git log`. Anything older than the document, or a document with no date, is no
  evidence: the row stays `diverges`.
