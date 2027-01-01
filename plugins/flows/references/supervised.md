# Supervised runs

Read this when /factory started the run, before anything else.

- **Whose answer.** Only the user approves. When the message that starts or continues a run says /factory started it,
  its flow.md gets the line `Supervised: batch record factory/<file> in the git common directory` under **Request**, as
  soon as flow.md exists (the batch record exists before the run starts); flow.md is committed, so no full path of that
  message goes into it. In a run with that line every answer is marked `User:` or `Supervisor (<stop>, …):`. Before you
  go on with a supervisor's answer, read the stop table, whose path the batch record gives: the answer passes only when
  it names every stop your question covers, each has exactly one line there, and that line says `fixed` or `check`.
  Record it as `by the supervisor (<stop>, …)`, never as the user's yes; "approved" in a gate's name stays, as the name.
  An answer to a question about findings may have two parts, each with its own mark; each is judged for the findings it
  names. An answer without a mark passes nothing yet: ask whether it is the user's own, once for each such answer. A
  clear yes counts as theirs, marked or not, and is not asked about again; a yes marked `Supervisor` does not count.
  Anything else passes nothing, and the question stays open. An answer the table doesn't allow passes nothing: ask again
  and say why. A later `User:` answer overrules a supervisor's: go back to that stop, as for a reopened gate or
  decision. This is the one exception to every rule of the flow that waits for the user; without that line in flow.md
  all of them hold as written.
- A gate the supervisor passed gets `, by the supervisor (<stop>, …)` after its date.
