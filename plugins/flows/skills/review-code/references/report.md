# Report

## The file

Always write `docs/audits/<YYYY-MM-DD>-review-<scope>.md` from [audit-template.md](audit-template.md): the scope
line, the findings table, the user's pick per finding, and what was fixed.

One ranked table of every verified finding, most severe first. `finding` is one sentence. `severity` is high, med or
low; a security finding keeps the words of its scale, with `critical` before high and `informational` last. `bucket` is
`fix before merge` (it ships something wrong, or [naming.md](../../../references/naming.md) puts it there) or `worth
doing`, so `all fix` resolves from the file alone. A finding older than the change is `worth doing` whatever its
severity, its `finding` starts `Older than the change:`, and the Verdict doesn't count it.

Every finding has evidence produced in this run: a command and its output, a quote with its line, a failing test.
Nothing from memory. The template's comments say what goes under the table.

## The screen

```
<scope line>
Verdict: <ready | N to fix before merge | blocked: <why>>[; red, accepted: <check>, …]
Lenses: <run, or combined>; skipped <lens> (<why>), …

Fix before merge
1 · <file:line> · <what breaks, when> · <fix>
…

Worth doing
6 · <file:line> · <what breaks, when> · <fix>
…

Waiting on you
a · <decision> — <your recommendation>
…

<n> more worth doing in docs/audits/<file>. Not checked: <what wasn't, and any risk you must know>.
```

- **Verdict:** a red check the user accepted doesn't make it `blocked:`; name it at the end of the line:
  `ready; red, accepted: npm test`.
- **Fix before merge** lists all of them, however many; **Worth doing** at most 5, and the last line counts the rest.
  Numbers run on across both, and a finding has the same number in the file's table, which is ranked by severity, so
  numbers there can be out of order. A finding older than the change keeps `Older than the change:` in its line on the
  screen.
- **Waiting on you**: every decision the user owes, each answerable from the reply alone (the decision, the options
  in a few words, your pick): the build's **Rulings**, its **Deviations** and their decisions, new `shortcut:` lines,
  and the **Parking lot** (Decide lists where each comes from). Lettered, so they don't clash with finding numbers.
  In a review a flow started, leave these four out: its Decide asks for them, once. With nothing left, drop the
  section.
- The last line ends with the run rules' footer as its "Not checked" part. It also counts the claims the docs lens
  returned that no every-claim pass has checked against the code. When a candidate was dropped as settled, it says
  `<k> settled by a recorded decision (in docs/audits/<file>)` too, so the user can reopen one.
