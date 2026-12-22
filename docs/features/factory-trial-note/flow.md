---
flow: implement
phase: done
now: 'Done: PR handed over for factory-trial-note.'
---

# Factory trial note: flow

## Request

> Ready ticket. Create docs/factory-trial-note.md with exactly two lines: "# Factory trial" and "This file was written
> by a worker of /factory." Done when the file exists with these two lines and npm test passes. No other file changes,
> apart from the run's own folder.

Supervised: table docs/stop-table.md in the supervisor's checkout, record factory/2026-12-22-factory-trial-note.md in the git common directory

## Artifacts

- Ticket: the text under **Request**.

## Gates

- Gate 1, ticket approved: 2026-12-22, by the supervisor (implement/gate-1)
- Gate 2, review-code: report approved: 2026-12-22, no picks, by the supervisor (review-code/findings)
- Gate 3, Decide: 2026-12-22, decisions and Parking lot by the supervisor (decide/decisions, decide/parking-lot),
  skipped rows by the user; the commit and the shortened `Supervised:` line: the user left the answer to the supervisor
  ("you can answer that!"), who chose yes
- Gate 4, Close: push and pull request, its text and the closing commit: 2026-12-22, by the supervisor (close/menu,
  close/pr-text, close/closing-commit)

## Skipped

- pstack `interrogate`, an offered extra pass: declined, by the supervisor (review-code/extra-passes).
- Review lenses tests, security, risk and naming-meaning: the change is one prose file, with no source, tests, input or
  interface.
- Rust lints and `scan-skills`: no Rust file and no skill changed.

All three accepted 2026-12-22, by the user: "okay :)".

## Grounding

Read directly, no `how` pass: the ticket adds one document and touches no subsystem.

- Files: `docs/factory-trial-note.md` (new; it doesn't exist on origin/main at 27bd9a82).
- `treefmt.toml`: prettier formats every `*.md`, and `docs/` is not under `excludes`.
- `flake.nix:69`: the commit hook runs treefmt, and the generated hook passes `--fail-on-change`.

## Findings

- Measured: the hook's treefmt, run on a scratch copy of the exact two lines, exits 1 ("unexpected changes detected")
  and writes a blank line between the heading and the sentence, so the file has three lines. The ticket's "exactly two
  lines" and the commit hook can't both hold without a change outside the ticket.

## Options

### How the file looks, given the commit hook

Picked: the two lines of text word for word, with a blank line between them (2026-12-22, by the user: "yes lghtm", to the
question that recommended this).

- Allow the blank line (recommended): the hook passes and no other file changes.
- Exclude the file in `treefmt.toml`: exactly two lines, but a second changed file.
- Skip the formatter for one commit: exactly two lines, but the next commit that touches the file fails.

## Plan review

## Tasks

Task 1: base 27bd9a82d6f73bfa623881cbeb5b4353afb2a49a, untracked at start: docs/features/factory-trial-note/flow.md; files clean

## Rulings

- 2026-12-22, review: the audit file goes into this run's folder, not `docs/audits/` — the ticket allows no other file
  changes — the review is missing where a reader of `docs/audits/` looks for it. Confirmed 2026-12-22.

## Parking lot

- `plugins/flows/steps/`: the `Supervised:` line puts two absolute local paths into flow.md, which the run commits, while
  the stop `decide/commits` passes only without a local path, so every supervised run stops there (skill fix, from /learn). Pick: a follow-up.

## Deviations

## Walkthrough

| goal                                                              | plan task | file:line                            | test                                                  |
| ----------------------------------------------------------------- | --------- | ------------------------------------ | ----------------------------------------------------- |
| the file holds the two lines of text, with the allowed blank line | Task 1    | `docs/factory-trial-note.md:1`, `:3` | none (prose); `cat -A` and treefmt `--fail-on-change` |
| `npm test` passes                                                 | Task 1    | -                                    | `npm test`: repo, node and rust passed                |
| nothing else changes                                              | Task 1    | -                                    | the files check: clean                                |

## Review

Verdict: ready, no findings, nothing fixed. Report: [review.md](review.md).

## Learned

- Nothing written: the ticket allows no other file changes. One line parked, under **Parking lot**.

## Run verdict

Worked as a whole: yes; clean: yes. By Decide's rules, 2026-12-22.
