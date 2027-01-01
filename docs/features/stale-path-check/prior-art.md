Source check (a fresh agent on another model, all 14 links opened): 44 claims confirmed, 1 not supported and reworded below, 0 couldn't open. 2 of 14 links name a version; the rest were read live.

Gaps: search engines often timed out. Not researched: in-repo checkers of Node.js, Rust tidy, LLVM, TypeScript, Kubernetes; markdownlint rules; any baseline-file implementation (none found); remark-validate-links issue threads. alint: docs only, not source. Kernel script: read from an Android mirror (6.12 tag), not mainline.

# Prior art: failing on stale repository paths in Markdown

## Implementations

1. **BobLib `docs_check.py`** (copy of [LHRE Docs Check](https://docs.lhre.org/tools/docs_check/)), [source](https://raw.githubusercontent.com/BobDyn/BobLib/main/Tools/docs_check.py).
   - Token: has `/` and ends in a known suffix or `/`; placeholders, globs, whitespace, brackets, `...` and URLs are rejected (`looks_like_path`).
   - Passes if found from the root or the document's folder, if any file ends with it, or if git-ignored. `.docs-check-ignore` holds path globs and `doc:` globs (for ADRs), each commented with why.

2. **alint [`markdown_paths_resolve`](https://alint.org/docs/rules/git-hygiene/markdown_paths_resolve/)**, made for AGENTS.md/CLAUDE.md.
   - A token counts only if it starts with a declared prefix (required, no default).
   - Skips fenced and indented blocks and `{{ }}`, `${ }`, `<…>`; strips `:line`, `#L<n>`, trailing slash; a glob passes if one file matches.

3. **Linux (read from an Android mirror of 6.12) [`documentation-file-ref-check`](https://android.googlesource.com/kernel/common/+/refs/tags/android16-6.12-2025-08_r26/scripts/documentation-file-ref-check)** (Perl).
   - `git grep`s all files for the anchor `Documentation/…`, evaluates wildcards with `glob`.
   - Deliberately gone files sit in a `%false_positives` map (referring file → target), reserved for historical mentions.

4. **TimeToBuildBob `doc-freshness-check.py`** ([blog post](https://timetobuildbob.com/blog/the-staleness-the-link-checker-cant-see/)).
   - Only tokens clearly anchored to a source directory; skips placeholders, generated trees, absolute and home paths.
   - Gates about 20 core documents; the full tree, mostly historical references, is report-only.

5. **Link checkers:** [remark-validate-links](https://github.com/remarkjs/remark-validate-links#options) (local links and headings in a git repo, `skipPathPatterns`), [markdown-link-check](https://github.com/tcort/markdown-link-check#disable-comments) (`disable-next-line` comments), [lychee](https://lychee.cli.rs/recipes/excluding-paths/) (`--exclude-path`).

## Approaches

### A. Off-the-shelf link checker

Shape: parse Markdown, resolve link targets. Used by: remark-validate-links, markdown-link-check, lychee.

- Good: no path heuristics. Costs: a new dependency [inferred].
- Bad fit: when paths are mostly in backticks; links checkers miss them [source: [blog](https://timetobuildbob.com/blog/the-staleness-the-link-checker-cant-see/)].

### B. Shape heuristic over every code span

Shape: slash plus suffix, then a chain of excuses, then an ignore file. Used by: BobLib/LHRE.

- Good: no prefix list; catches renamed top-level folders via `suspicious` [source: script].
- Costs: the excuses hide real staleness: a suffix match anywhere passes, and a bare `folder/` that is not found is never flagged [source: script]. Extensionless files without `/` are missed [inferred].
- Bad fit: repositories where same-named files recur (`plugin.json`, `hooks/hooks.json`) [inferred].

### C. Anchored prefixes

Shape: only tokens starting with a known root directory must exist. Used by: alint, kernel; the blog script is close.

- Good: predictable; a wrong default causes false positives [source: alint].
- Costs: a missing prefix is silent [source: alint]. A renamed top-level folder drops out if prefixes are derived from the current tree [inferred].
- Bad fit: documents that write paths relative to their own folder [inferred].

## Naming a file that is gone on purpose

- Central glob list with reasons; LHRE: a "known stale" entry is [debt](https://docs.lhre.org/tools/docs_check/).
- Map keyed by (referring file, target): narrower than a global glob (kernel).
- Inline comment (markdown-link-check); remark's [`ignore`](https://github.com/remarkjs/remark-message-control#ignore) covers the following node.
- Excluded documents (LHRE `doc:`, because merged ADRs keep old paths).

The BobLib script never reports an unused ignore entry [source: script, `check`], so its list can go stale silently [inferred]. Failing on unused entries looks cheap in a hand-written check (a guess, no source).

## Constraints from specs and libraries

- [CommonMark code spans](https://spec.commonmark.org/0.31.2/#code-spans): delimiters are equal-length backtick runs, line endings become spaces, one surrounding space is stripped. A span can wrap across lines, so a per-line regex misses it [inferred].
- [marked lexer](https://marked.js.org/using_pro#the-lexer) yields a token tree including `codespan` and `link`. Its examples show no line numbers, so reporting `file:line` needs extra work [inferred].
- [`git ls-files`](https://git-scm.com/docs/git-ls-files): `--cached` is the index; add `--others --exclude-standard` for new files; `-z` avoids quoted names. It lists files, so folders must be derived, and unstaged deletions stay listed (the script filters with `is_file`).
- [`git check-ignore`](https://git-scm.com/docs/git-check-ignore#_options) can ask whether a missing path is a git-ignored output.

## Pitfalls

- Noise is the main risk: the blog's tests grew from 13 to 38, almost all "not-matching" cases, because a noisy checker gets ignored [source: blog].
- Gitignored outputs are legitimately absent [source: LHRE]. Here that covers `.claude-plugin/` and built `lib/`, which exist locally after a build but not in a fresh checkout, so checking the filesystem can differ between machine and CI [inferred].
- LHRE skips some paths when submodules are not checked out, so CI can be weaker than local [source: [LHRE](https://docs.lhre.org/tools/docs_check/#what-it-skips)].
- Auto-fixing means guessing the new location, so alint refuses to [source: alint].

## For this repository [inferred]

C or a B/C mix fits the existing `check-repo.mjs` with no new dependency: take prefixes from the top-level entries plus a short list of former ones, resolve from the root and then the document's folder, check against `git ls-files`, and keep a (document, path, reason) allowlist that fails on unused entries.
