# A supervisor answers in its own name

The conductors stop about a dozen times per run, and only the user could answer. /factory runs several of them at once
under a supervisor agent, so some stops have to pass without the user. The first conductor's rule was "Claude proposes
and recommends; the user decides" (`27aed1f6`), and an agent in the user's seat tends to agree, defers to what the
worker says and is weakest where the scope is unclear (`docs/features/flow-factory-2/research.md`, E43, E44, E49, E69).

So there are two kinds of answer, and they never mix. The user's answer is the only one that approves. The supervisor's
answer lets the run pass a stop that the project's stop table gives it, is recorded under the supervisor's name with the
table line, and can be overturned by the user, which takes the run back to that stop. A stop the table doesn't name is
the user's. Without a supervisor nothing changes: every stop waits for the user.

## Considered options

- **The supervisor's answer counts as the user's.** Rejected by the user: "my answer is my answer and the senior answer
  is the senior answer". The record would claim approvals that never happened.
- **The supervisor decides for each question whether to answer or forward.** Rejected: telling a clear question from an
  unclear one is what models do worst.
- **A mode without questions for build runs.** Kept as the fallback if T3's question channel fails; it changes the
  conductors, and nothing would stop a wrong turn before the pull request.
- **A block on merging in the user's settings.** Not wanted. That no agent merges is an instruction only.

## Consequences

- A run's record names who passed each gate, so whatever reads a Gates line can't take it for the user's approval.
- The stop table is part of the project and read from the supervisor's checkout: a worker's branch can't change the
  rules it is judged by.
- A new stop in a conductor is the user's until the table gets a line for it.
