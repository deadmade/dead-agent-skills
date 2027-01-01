# Prior art: skill repairs

Source check (a fresh agent, 2027-01-01): 33 cited claims confirmed, 1 not supported and 1 naming the wrong rule (both corrected below), 0 could not be opened; 3 inferences narrowed.

Gaps: web search timed out partway. Claude Code docs are current (installed 2.1.358; CI pins 2.1.334), prettier source is `main`. No third-party cleanup skill with backups found, no false-positive rates for code/data/diagram detection, nothing on moving wide tables into separate files. Nothing tested by running it.

CC = https://code.claude.com/docs/en

## (a) Backups from a cleanup command

- Protected paths include `.claude` (project and home). Manual/`acceptEdits` prompt, `dontAsk` denies, settings allow rules don't help. [Protected paths](https://code.claude.com/docs/en/permission-modes.md#protected-paths)
- Exceptions: `.claude/worktrees/`, own plan files, a background session's `~/.claude/jobs/<id>/tmp/`, `.md` in auto-memory and agent-memory folders (not with `--restricted`). `plugins/data` and `skills/` are not listed (same section).
- `claude -p` starts in Manual (2.1.302+) and denies what needs approval. [-p runs](https://code.claude.com/docs/en/permission-modes.md#tool-calls-denied-in-claude--p-and-agent-sdk-runs)
- Additional directories: readable; edits follow the permission mode. [Working directories](https://code.claude.com/docs/en/permissions.md#working-directories). Inside them, plain `-p` needs `acceptEdits` or an allow rule; elsewhere only an allow rule helps, and for a protected path neither does [inferred].
- Temp: only the session scratchpad is documented as prompt-free. It needs a claude.ai login, the Anthropic API and artifacts not disabled; the OS may clear it. [Scratchpad](https://code.claude.com/docs/en/claude-directory.md#session-scratchpad-directory)

| Approach                                  | Shape, user                                                                                                                                                                                                     | Good / cost                                                                                                                                                        | Bad fit                               |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- |
| Program writes its own backups            | Claude Code keeps five copies of `~/.claude.json` in `~/.claude/backups/`, removed synced skills in `skills/.trash/` ([application data](https://code.claude.com/docs/en/claude-directory.md#application-data)) | No tool-write prompt [inferred] / needs a script, approved as Bash [inferred]                                                                                      | prompt-only skill [inferred]          |
| Working or added folder outside `.claude` | Plain writes                                                                                                                                                                                                    | Durable / needs ignoring and a write grant [inferred]                                                                                                              | repo must stay untouched [inferred]   |
| Scratchpad                                | Per-session temp                                                                                                                                                                                                | Prompt-free [source above] / lasts as long as the transcript (30 days by default), but the OS can clear it on restart, and it needs the login above [source above] | the only undo of something [inferred] |

Comparable: [`claude purge`](https://code.claude.com/docs/en/claude-directory.md#clear-local-data) has `--dry-run`, prints the plan, asks once, and warns what it leaves.

Pitfalls: Read and Edit deny rules don't see files a Node script opens itself ([Read and Edit](https://code.claude.com/docs/en/permissions.md#read-and-edit)); that protected paths miss them too is [inferred]. Exemptions have diverged from docs ([#36497](https://github.com/anthropics/claude-code/issues/36497), old versions); plugin data prompted ([#41156](https://github.com/anthropics/claude-code/issues/41156), closed not planned). `.md` backups inside memory may be read as memory [inferred].

## (b) Web pages in headless runs

- `--allowedTools` takes rule syntax: `"WebFetch(domain:example.com)"`. [Rule formats](https://code.claude.com/docs/en/tools-reference.md#configure-tools-with-permission-rules-and-hooks)
- `*.example.com` excludes the apex; bare `WebFetch` or `domain:*` allows all. [WebFetch rules](https://code.claude.com/docs/en/permissions.md#webfetch)
- Some documentation domains are preapproved. Cross-host redirects return only the new URL. [WebFetch behaviour](https://code.claude.com/docs/en/tools-reference.md#webfetch-tool-behavior)
- Trap (same section): with a claude.ai login, fetching can go through the `web-fetch` subagent; `system/init` then lists no `WebFetch` tool. Rules still apply. A test reading the transcript must allow for both [inferred].

## (c) Code, data or diagram in a fence

| Approach                  | Who                                                                                                                                                                                                                                          | Good / cost                                 | Bad fit                               |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------- |
| Tag decides               | [rustdoc](https://doc.rust-lang.org/rustdoc/write-documentation/documentation-tests.html#attributes): untagged is code, `text` opts out; [MD040](https://raw.githubusercontent.com/DavidAnson/markdownlint/main/doc/md040.md) requires a tag | Deterministic / authors must tag [inferred] | replies you can't make tag [inferred] |
| Parse or multiple signals | [promptfoo](https://www.promptfoo.dev/docs/configuration/expected-outputs/deterministic/#contains-sql): SQL tag optional, content parsed; HTML needs two indicators                                                                          | Precise / per language [inferred]           | any language [inferred]               |
| Detect language           | [SO classifier](https://arxiv.org/abs/1809.07954): 77.7% on snippets alone, 24 languages                                                                                                                                                     | No tags / often wrong [source]              | pass/fail gate [inferred]             |

[highlight.js 12 removed `highlightAuto`](https://highlightjs.readthedocs.io/en/latest/api.html#removed-in-v12). For a leak check: treat `text`, data tags and `mermaid` as not code, decide explicitly what untagged means [inferred].

## (d) Prettier tables

- Cells are padded to the widest; compact only when `proseWrap: never` and over print width ([source](https://raw.githubusercontent.com/prettier/prettier/main/src/language-markdown/print/table.js)). The [options page](https://prettier.io/docs/options) lists no table option.
- `<!-- prettier-ignore -->`, or `-start`/`-end` (top level, blank line before each comment). [Ignore](https://prettier.io/docs/ignore#markdown)

Approaches:

- **Accept padding.** Nothing to do; one long cell rewrites every row ([#12074](https://github.com/prettier/prettier/issues/12074), open). Bad for wide evidence [inferred].
- **Ignore comment or third-party plugin** (both in #12074). Compact; adds noise or a dependency [inferred].
- **List per record.** [Google's guide](https://google.github.io/styleguide/docguide/style.html#use-tables-wisely) prefers lists for prose-heavy cells. Longer, harder to compare across records [inferred].

[remark-gfm](https://raw.githubusercontent.com/remarkjs/remark-gfm/main/readme.md) has `tablePipeAlign`/`tableCellPadding`; that is another formatter.

## (e) Stopping billed cases early

- **First failure or error:** [pytest `-x`/`--maxfail`](https://docs.pytest.org/en/stable/reference/reference.html#command-line-flags). Setup reports count too; collection errors abort before any test ([source](https://raw.githubusercontent.com/pytest-dev/pytest/main/src/_pytest/main.py)). Cheapest; hides how many cases fail [inferred]. Bad for measuring a rate [inferred].
- **Error threshold, apart from scores:** [Inspect AI `fail_on_error`](https://inspect.aisi.org.uk/errors-and-limits.html#failure-threshold): true (default) stops on the first errored sample; false, a share or a count tolerate more; `retry_on_error` retries. More knobs [inferred].
- **Run all, rerun errors:** [promptfoo](https://www.promptfoo.dev/docs/usage/command-line/#retry-errors) `--retry-errors`. Full picture at full price [inferred].

For 20 sessions: abort on the first setup error (nothing later can succeed with a dead login; a rate limit or a network error can pass), and on the first leak only if pass/fail is all you need [inferred]. In `claude -p` JSON check `is_error`: auth and rate-limit failures set it while `subtype` stays `success` ([structured output](https://code.claude.com/docs/en/headless.md#get-structured-output)).

Pitfall: promptfoo missed one quota code, so a dead key retried for about 20 minutes ([#10855](https://github.com/promptfoo/promptfoo/issues/10855), closed).
