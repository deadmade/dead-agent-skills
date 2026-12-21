import pathlib
p = pathlib.Path('docs/features/shared-theme/flow.md'); t = p.read_text()
log = """## Plan review

### Round 1

Four reviewers (workflow `wf_243ce1fa-cff`): [correctness](review/round1-correctness.md), [fit](review/round1-fit.md),
[simpler](review/round1-simpler.md), [naming](review/round1-naming.md). 0 blocking, 13 should-fix, the rest consider.
The user took every recommendation (2026-12-20): the installer's copy goes, one Cobalt, the chat dot Cobalt, the rest
as recommended.

- Installer copy dropped (S1, N3, F5, C8): no `terminal` key or `theme.ts`; one `ACCENT = 'blue'` constant, page
  colours deleted (D7, Task 6).
- `NO_COLOR` test dropped (F2, C4): `FORCE_COLOR` wins (measured by two reviewers); `view.ts:41` is now must-not-change.
- Every `var(--x)` a page uses must be defined, one test per page (F4, C1, Review Focus 4); hairline role renamed
  `divider` so a leftover `--line` is caught (N1, D12); gate markers and `.edge.is-hot` named (C1, C5).
- `readTheme` checks hex, missing and extra roles and BPMN colours (C2); contrast by role class, hard-coded in the
  script, a role in no class refused (S5, D4).
- Mermaid gets cluster, note and secondary/tertiary borders and `fontFamily` per mode (C3, Task 2).
- `draw.test.mjs:131` added to the BPMN task (F1); `departments` renamed `bpmnColours`/`COLOURS`, the picture defaults
  `LIGHT` (N4, N5, N7, F9).
- `accentText` dropped (S3, D11); `.miss` uses `error`, gone marks `del` (N6); the chat dot becomes Cobalt and its
  comment is fixed (F10, N2, D8).
- ADR 0024 says three copies and no installer copy, and is committed in Task 1 with the glossary (F3, C7); glossary
  drops "sizes" (N10); D3 written with the keys (N11).
- Names: generator `scripts/theme-copies.mjs` (N8), `expectedCopies` (N12), "diagrams page" (N9); slug kept, commits say
  "the theme" (N13).
- Copies stay under prettier: one property per line, CSS as a template literal, a check step (F6, S4 option 2); test
  expectations assert with `some` (F7, C6); installer tests name their `.ts` files (F8).
- Tasks folded from 7 to 6: the BPMN and flows copies land with the theme file, so no copy is committed unguarded (S2).
"""
assert t.count('## Plan review\n\n## Tasks') == 1
t = t.replace('## Plan review\n\n## Tasks', log + '\n## Tasks')
t = t.replace('- Plan: [plan.md](plan.md) (7 tasks)', '- Plan: [plan.md](plan.md) (6 tasks)')
t = t.replace('now: Plan written (7 tasks); running the four plan reviewers.', 'now: Plan review round 1 folded in; fix check and fresh eyes running.')
t = t.replace("""- Gate 1, spec and Design section approved: 2026-12-20. Reopened 2026-12-20: Files block gains the test files and the installer callers the tasks touch;""",
 """- Gate 1, spec and Design section approved: 2026-12-20. Reopened 2026-12-20: Files block gains the test files and the installer callers the tasks touch; plan review round 1 drops the installer copy, renames roles (D3, D12) and rewrites D4, D5, D7;""")
p.write_text(t)
