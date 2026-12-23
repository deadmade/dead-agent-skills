# Records: the last two approvals, and the build's own decisions

Checked 2026-12-22 on ca1ae8ad.

## Short answer

1. **The last two approvals.** No record is missing in practice. Say that Decide's outcome lines, and the closing commit
   for the pull request, are the record. One case does need a Gates line: an answer given by /factory's supervisor.
2. **The build's own decisions.** The order in the text is wrong, but lost nothing so far: all 6 observed finishes
   copied first, then deleted. The text also names a source that didn't exist: the "Rulings I made" list was written
   before the copy in 0 of 6. Say: copy from the ledger, before deleting it.

## 1. Who wrote what (measured)

Newest version of each flow.md in `git log --all` and the 10 worktrees: 57 finished build runs since Decide exists
(26a21a4e, 2026-11-06). Left out: research, one abandoned run, older runs without a "Done"/"Closed" `now:`.

| What flow.md holds                                                    | Runs            |
| --------------------------------------------------------------------- | --------------- |
| a Gates line for Decide                                               | 25 of 57        |
| no such line, but explicit marks (confirmed, accepted, a Decide note) | 31 of 57        |
| only the Run verdict line                                             | 1 of 57         |
| a Gates line for the pull request                                     | 2 of 51 PR runs |
| `now:` that says how the branch ended                                 | 57 of 57        |

- The one: `web-mcp-browser-warning-bars`. It had no rulings; its two Skipped rows were never marked accepted.
- Words: 21 lines say "Decide" (`Gate 4, Decide: 2026-12-21, all decisions confirmed`), 4 say only "decisions".
- Both PR lines are from supervised /factory trials (`factory-trial-note` Gate 4, `factory-trial-hint` Gates 5 and 8).
  So E10 in smaller-flows' `rules-run.md` is wrong to say that gate "can't get a line at all": the closing commit can
  carry it, as it carries `Done: PR handed over`.

**Who reads such a line** (verified by reading and grep):

| Reader                         | What it reads                                                                                |
| ------------------------------ | -------------------------------------------------------------------------------------------- |
| `compose.ts:229-241`           | counts `[step: gate]` lines in a flow's source; never a flow.md                              |
| `flows-uses.mjs:126-172`       | that templates and `gate.toml` keep the line's shape; never a run                            |
| flows' own scripts             | no script reads **Gates** (grep of their `.mjs` files)                                       |
| resume (`start.toml`)          | `phase:`, `now:`, then the whole file                                                        |
| `/implement` (`SKILL.md:40`)   | `execution:` on Gate 2's line only                                                           |
| Run verdict (`decide.toml:54`) | a `Reopened` on a Gates line, only to ignore it                                              |
| `/learn` (`SKILL.md:51`)       | rulings, deviations, rejected options, review verdict; not Gates                             |
| `/factory` (`SKILL.md:70,118`) | the worker's flow.md for where it stands; its own answers go in the uncommitted batch record |

**What goes wrong without it** (inferred): almost nothing.

- Stopped after Decide's yes: the outcome lines, the Run verdict and `now: … pick how the branch ends` are already
  there.
- Stopped after the PR yes, before the closing commit: the gate is asked again. A Gates line would sit in that same
  commit, so it wouldn't help.

**The real gap is supervised runs** (measured). In both trials the rulings say plain "Confirmed", though the supervisor
answered. Only the Gates line says so. `run-rules.toml` wants every such answer recorded as `by the supervisor`, but
names no place for these two gates.

`gate.toml`'s "record it as one line" can also be read as covering every gate.

## 2. The build's own decisions (measured)

Transcripts here start on 2026-12-21. They hold 5 finished builds that used an executor, with 6 finishes.

| Run (executor)                         | `Ruling:` lines in ledger | Minors in ledger                       | Not in flow.md at the end                               | Copy, then delete                   |
| -------------------------------------- | ------------------------- | -------------------------------------- | ------------------------------------------------------- | ----------------------------------- |
| shared-theme (subagents, flows 0.6.87) | 2; 1 missing before copy  | 16; 16 missing before copy             | 3 minors not named; the rest summed up, parked or fixed | 07:58:51, 07:58:55                  |
| faster-tests (subagents)               | 2; 0 missing              | 22 (21 as counts, 1 tagged); 3 missing | the same 3, all trivial                                 | 15:12:35, 15:12:39                  |
| mutation-testing (subagents)           | 5; 0 missing              | 15 (1 parked); 15 missing              | 0 known: 8 copied, 7 taken as fixed                     | 21:14:37, 21:14:45                  |
| task-factory (native)                  | 0                         | 0; minors written straight to flow.md  | 0 known                                                 | deleted only after Decide's commits |
| factory-trial-hint (subagents, twice)  | 0                         | 0; minors written straight to flow.md  | 0 known                                                 | same command, both times            |

- Missing before the copy: 1 of 9 rulings, 34 of 53 minors. Rulings are written live; minors often aren't.
- Lost for good: no ruling, 6 minors. **None because of the deletion order.** They were left out while the ledger still
  existed. shared-theme's flows version had no copy rule for minors yet (#244).
- 2 of faster-tests' 3 stood only in the reviewer's reply; its ledger held a count. Copying the ledger can't save those.
- Compaction between deletion and copy: 0 of 6. One came 19 seconds before a copy (`factory-trial-hint`, 12:04:46). The
  run read the ledger again at 12:04:50 and copied at 12:05:05. With today's order there would have been no ledger.

**Why the text is as it is** (verified, `superpowers-v7-1-follow-up`, F2/D11): it once said "before either executor
deletes its workspace", which skipped the copy when the workspace was kept (final review not clean, or not run). The fix
must cover both cases.

## 3. Smallest wording

**A. Decide.** Today `decide.toml`, after "Once Ready, write the gate's outcome…"; later the same step, in
`references/deciding.md`:

> These lines and the Run verdict are this gate's record; it needs no line under **Gates**.

**B. Close.** Today `close.toml`, end of **The closing commit**; later also `deciding.md`:

> This commit is the PR gate's record; it needs no line under **Gates**.

**C. Supervised runs.** Today `run-rules.toml`, **Whose answer**, after "never as the user's yes"; later
`references/supervised.md`:

> Decide's answer and the PR gate's each get a line under **Gates** for this, the PR gate's in the closing commit.

**D. /review-code.** Drop "; Decide's gate under **Run verdict**" (`SKILL.md:56`), or A contradicts it.

**E. The copy.** Today `deviations.toml`, **Rulings**, from "When the executor…" to "…final-review finding names none";
smaller-flows' Task 5 moves this to `execute.toml`, so `references/executing.md`:

> When the executor's final review is done or skipped, and before anything is deleted (also when the workspace stays),
> copy from its ledger (`progress.md`) into flow.md: each `Ruling:` line missing from **Rulings**, dated, and each
> `minor (deferred)` line missing from **Parking lot**, as `` `<file>`: <one-liner> (deferred minor, Task <N>) ``.

Keep the rules on "final review" in place of the task or file, on minors the final review fixed, and "Decide reads only
flow.md". The live-write rule stays in `deviations.toml` (`building.md`).

smaller-flows' plan moves this paragraph but keeps the order.

**Markers.** The existing ones are enough. All four quotes are still in the pack (measured with `checkOverrides`' own
comparison):

- both executors: "into your final message under "Rulings I made", in the order you made them"
- both: "and every `minor (deferred)` line under "Deferred minors". Both lists are exhaustive"

They cover the destination. The order needs none: both packs say "Before you delete anything, collect every ledger line
containing `Ruling:`", so E agrees with them.

## Not checked

- Builds before 2026-12-21 or on other machines: no transcripts here.
- Whether each of mutation-testing's 7 minors was really fixed: three are in the fix brief, the rest is inferred.
- The 31 "explicit marks": found by search and spot reading, not line by line.
- smaller-flows' plan is still in review; names may change.
