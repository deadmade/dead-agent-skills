# Audit template

Copy everything below the line into `docs/audits/<YYYY-MM-DD>-review-<scope>.md`, with the title and the scope line
filled in.

---

```markdown
# Review: <scope>

<scope line>

## Findings

<!-- In a review the user started, first each check's result and what the user accepted. Then every verified finding,
most severe first, `confirmed` or `plausible` in the evidence; `bucket` is `fix before merge` or `worth doing`, so
`all fix` resolves from this table. Then the dropped count, and one `Settled: <candidate> — <decision file:line>` line
per candidate a recorded decision settled. After the gate: `Picks: <finding numbers> | none`, then one line
`Fixed <date>: <number>` per pick once its check passes. -->

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |

## Tasks

<!-- One line per task: `Fix <n>: base <id>`, or `Check <n>: base <id>` for a red check's /fix, then `files clean` or
`deviation` (see Deviations). -->

## Rulings

<!-- Calls the fixes made on their own (not deviation-class), one line each, as they are made. -->

## Parking lot

<!-- Cleanups and ideas outside a fix, one line each (`file`: what); not done. The user picks at Decide. -->

## Deviations

<!-- Decisions that go to the user, one per `### <deviation>` heading, then `Status: open` or
`Status: decided <date>: <what>`; below it, why the pick doesn't hold and the options with a recommendation. -->

## Skipped

<!-- Checks and lenses skipped, and why. -->

## Run verdict

<!-- The model's, at Decide, by Decide's rules: worked as a whole and clean, each yes | no | not checked. -->
```
