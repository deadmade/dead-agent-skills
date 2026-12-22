# T3 Code: running /factory's workers

**On this host** a worker is a delegated task of T3 Code, in a thread and worktree of its own.

- **Needs T3 Code in full access.** Without `delegate_task` and `t3_pending_request` in this session, or when
  `orchestrator_capabilities` reports a `runtimeMode` other than `full-access`, say so and start nothing: a worker's
  permission prompt would reach nobody. Load T3's tools by name first when they are deferred.
- **Start** a worker with `delegate_task`: `isolation: "worktree"`, `mode: "async"`, `target.model` the newest Opus,
  and in `task` the first message, its slash command first (`/flows:fix …`). Its text has to allow subagents, because T3
  tells a child to start none otherwise. When all are started, end your turn. T3 wakes this thread at every stop and
  every end: never poll.
- **Woken by a blocked task:** a question is pending. `t3_pending_request` with `read`, then `respond` with `answers`
  keyed by the exact, whole text of each question. The value is your whole marked answer, as free text, also when the
  question offers choices. Several questions in one request: respond once, when all of them have an answer, yours and
  the user's. A wrong key is dropped without an error: when the worker's next step doesn't fit the answer, read its
  thread. Never send a message to a worker whose question is pending; what you have to say goes into the answer.
- **Woken by a completed task:** it may still be a stop. Read `task_status`, then the run's flow.md, and take the first
  that fits:
  1. `waiting_for_children`: end your turn.
  2. Its `now:` is `Waiting for you: /implement <slug>`, or the run is at `phase: done`: it has finished (**Finish**).
  3. Its last message asks something, or `now:` starts with `Waiting for you`: a stop. Answer with `t3_thread_send`,
     which returns a new task id for the batch record.
  4. Otherwise send one "go on". The second time, the task is blocked (**Blocked**).
- **The next command** (`/flows:implement <slug>`, `/flows:design-feature <report>`) and a restart go to the worker's old
  thread with `t3_thread_send`. When a restart fails, tell the user: a new worktree would lack the uncommitted run.
- **Stop a worker** with `task_cancel`.
- **The pull request:** `pull_request_create` with `head` and `base`. When its push fails, write the title and
  the body to files and run `git push -u origin refs/heads/<branch>:refs/heads/<branch>` (`-u`, so that the worker sees
  that its branch is pushed), then
  `gh pr create --head <branch> --base <default branch> --title "$(cat <title file>)" --body-file <body file>`. Then
  `watch_pull_request`, and end your turn.
