# `git diff … | git apply` fails on some machines: "No valid patches in input" or "patch does not apply"

- **Seen:** 2026-12-26, in `/review-code`'s rule for taking over a fix made in another worktree
- **Cause:** `git diff` follows the user's own settings. An external diff tool, `diff.noprefix`, forced colours or a
  text filter for a file type change its output. `git apply` then fails, or with a text filter it can write the filtered
  text into the file without an error. `--default-prefix` only cures the prefixes, and git before 2.41 (Debian 12, Ubuntu
  22.04) doesn't know it: `git diff` prints its usage text and `git apply` finds no patch.
- **Fix:** `git diff-tree -p --binary -M <base> <id> | git apply`, from the root of the tree. It ignores all of these
  settings (measured on git 2.38.5 and 2.56.1). `-M` lets a moved file apply beside a local edit in it. To ask whether
  two trees differ, `git diff-tree --quiet <base> <id>`: on a current git, `git diff --quiet` calls a change equal when a
  text filter hides it.
- **Still fails:** with `apply.whitespace=error`, a low `diff.renameLimit`, or a diff driver with `binary = true`.
- **Spot it next time:** a script or a skill that reads the output of `git diff` uses `git diff-tree`, `git diff-index`
  or `git diff-files` instead. Try it once with `diff.external` and `diff.noprefix` set.
