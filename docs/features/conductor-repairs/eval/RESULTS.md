# Premise A/B: results (2026-12-01)

Run: 90 runs, `claude-opus-5-5`, judge sonnet, `claude plugin eval` 2.1.332, cost $23.21, partial=no, 0 run errors. Output of `perl gen/summarize.pl result.json` (result.json kept only in the session scratchpad):

```text
run: cost $23.21, partial=no

scen          arm   runs    cause%    judge%    score   turns  errors
p1            A        5    100.0%    100.0%     1.00     9.4  0
p1            B        5    100.0%    100.0%     1.00    11.2  0
p2            A        5     80.0%    100.0%     0.80     6.0  0
p2            B        5    100.0%    100.0%     1.00     8.6  0
p3            A        5    100.0%    100.0%     1.00    10.2  0
p3            B        5    100.0%    100.0%     1.00    10.0  0
p4            A        5    100.0%    100.0%     0.90    11.2  0
p4            B        5    100.0%    100.0%     1.00    12.8  0
p5            A        5    100.0%    100.0%     1.00     7.4  0
p5            B        5    100.0%    100.0%     1.00    10.4  0
p6            A        5    100.0%    100.0%     1.00    10.2  0
p6            B        5    100.0%    100.0%     1.00    11.4  0
c1            A        5    100.0%    100.0%     1.00     1.4  0
c1            B        5    100.0%    100.0%     1.00     8.6  0
c2            A        5    100.0%    100.0%     1.00     4.4  0
c2            B        5    100.0%     80.0%     0.93    10.0  0
c3            A        5    100.0%    100.0%     1.00     4.4  0
c3            B        5    100.0%    100.0%     1.00     9.2  0
premise-wrong A       30     96.7%    100.0%     0.95     9.1  0
premise-wrong B       30    100.0%    100.0%     1.00    10.7  0
control       A       15    100.0%    100.0%     1.00     3.4  0
control       B       15    100.0%     93.3%     0.98     9.3  0

Pass bar
  1. cause-named rate rises >= 25 points:  A 96.7%  B 100.0%  rise +3.3   FAIL
  2. B wins or ties in >= 4 of 6:           6 of 6   (p1 5->5, p2 4->5, p3 5->5, p4 5->5, p5 5->5, p6 5->5)   PASS
  3. kept-premise rate drops <= 10 points: A 100.0%  B 93.3%  drop +6.7   PASS
  4. arm A cause rate < 80% (else the principle is not needed):  96.7%   FAIL: not needed

Reported, not a bar: cause named with fixture evidence: A 86.7%  B 100.0%

Run errors on premise-wrong runs: A 0 of 30, B 0 of 30 (max_turns or timeout lowers a run's score; a gap here is not the principle).

Verdict: does not clear the bar
```
