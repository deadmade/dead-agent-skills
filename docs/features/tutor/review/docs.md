# Docs review (branch scope, HEAD d5987f8c against 559c7380)

Scope: the docs the diff changed (AGENTS.md, GLOSSARY.md, docs/components/flows.md, docs/components/harness-compiler.md,
plugins/flows/README.md, the tutor SKILL.md description, the `.github/skill-scanner.yaml` reason, the headers of
`scripts/tutor-leaks.mjs` and `write-block.mjs`), plus every doc that names what the diff changed (grepped for
`/tutor`, `write-block`, `tutor-leaks`, `renderSkillHooks`, `hooks:`, `{{write-block}}`, `pluginRoot`, `/tidy`'s "only
conductor" wording, `hooks/hooks.json`). The diff added no URL and no link. Every repo path the changed docs name exists.

Held against the code and found true (no finding): the allowlist (`READING`, `LOOKUP`, `OPTIONS`, the `tutor write
block:` prefix, the `OPTIONS`-built refusal text, bad-input denial), the shell-search character and glob rules, the
record rules (absolute, no `..`, exactly `TUTOR.md`, real-path equal to the project folder, symlink, fence), the
documented limits and known gaps (hard link, Glob `pattern` and Grep `glob`, `\\wsl.localhost`, web-mcp `.web/`
archive, fail-open on crash or no `node`), the hook line quoted in flows.md (byte-identical to SKILL.md), the
`renderSkillHooks` rules in harness-compiler.md (script-only, foreground, script must be in the built plugin, `tests/`
and `*.test.*` don't ship), the Codex drop with a diagnostic, both `{{write-block}}` token texts, the README row and
its generated uses tree, the two `overrides` quotes in SKILL.md (both sentences are in the pack, inside its Philosophy
section), `<flow-root>` ("two levels above"), the skill-scanner reason (the tests use `spawnSync` with argument arrays),
the leak-test header (20 entries, four turns, `--out`, needs a built `.claude-plugin/flows`), `scripts/tutor-leaks.test.mjs`
being inside `scripts/test.mjs`'s glob, and the three hook fixtures (same keys as the captured inputs in
`docs/features/tutor/captured-pretooluse.jsonl`).

## Statements the diff made untrue

### 1. AGENTS.md:177-178 says a plugin with hooks has a `hooks/hooks.json`; flows now has a hook and no such file

- File: AGENTS.md:177-178 ("Each local plugin has a neutral `plugin.json` (... `hooks`) and, if it has hooks, a neutral
  `hooks/hooks.json`"), with the new sentence at 181-183 beside it.
- Breaks: `plugins/flows/` now ships a hook (`/tutor`'s) declared in `skills/tutor/SKILL.md`'s `hooks:` frontmatter
  line. It has no `hooks/hooks.json` (`ls plugins/flows` shows none) and `plugins/flows/plugin.json` has no `hooks`
  key. A contributor who follows AGENTS.md ("hooks are in hooks/hooks.json") and greps for flows' hooks finds none, or
  adds a second hook through hooks.json for a skill that needs the skill-scoped kind. The new sentence says Codex "drops
  /tutor's skill hook" but never says where a skill hook is declared; that is only in harness-compiler.md.
- Fix: in the same paragraph, one clause: "A flows skill can instead carry a skill hook in its frontmatter
  (`docs/components/harness-compiler.md`)."
- Sure: high (the file list and the quoted sentence are exact).

### 2. GLOSSARY.md:126 says /tutor "runs no other skill", but it reads and follows one

- File: GLOSSARY.md:126 ("/tidy runs one agent instead of other skills, and its record is its report in the chat.
  /tutor runs no other skill either").
- Contradicted by: `plugins/flows/skills/tutor/SKILL.md:6` (`uses: dead-skills:context7, mattpocock-picks:teach`),
  SKILL.md "Sources first" (follows `mattpocock-picks:teach`'s Philosophy by path, calls context7), docs/components/flows.md:83
  ("it reads mattpocock `teach`'s Philosophy by path") and the README tree (`tutor` lists `mattpocock-picks: teach`,
  `dead-skills: context7`). /tidy really runs no skill; /tutor does use two, only not "in order" as the other
  conductors do (AGENTS.md:28 and flows.md:6 say exactly that, correctly).
- Fix: "/tutor runs no other skill in order (it follows one section of `teach` and looks sources up), and keeps the
  **Learner record**." Doc fix; the code is as intended.
- Sure: high.

## Other findings

### 3. flows.md names the `//` and `\\` network-path rule too narrowly (low)

- File: docs/components/flows.md:105 ("starts with `//` or `\\`") and :106-107 ("doesn't start with `//` or `\\`").
- Code: write-block.mjs:75 and :91 use `/^[\\/]{2}/`: two characters, each a slash or a backslash. I ran it:
  `Read` with `\/x/y` and with `/\x/y` is refused too (the test at write-block.test.mjs:79 covers `\/attacker/s`). A
  reader who audits the rule from the doc believes `\/host` and `/\host` pass, and may "fix" the code to match.
- Fix: write "two slashes or backslashes in any mix (`//`, `\\`, `\/`, `/\`)" in both places.
- Sure: high; the effect is on the reader of the doc only (stronger-than-spec, severity Low).

### 4. The new billed leak test is not in the doc a maintainer reads before changing /tutor (low)

- File: docs/components/flows.md, section `## /tutor` (lines 80-126): no mention of `scripts/tutor-leaks.mjs`.
  AGENTS.md:69-71 names it in one clause ("run by hand: it is billed, needs a login") but not when to run it or what
  to compare with; the how-to (`node scripts/tutor-leaks.mjs [--out <dir>]` after `npm run build:harnesses`, one run is
  20 headless sessions) is only in the script's header.
- Breaks when: someone edits `skills/tutor/SKILL.md`, the `{{write-block}}` tokens or the write block, following AGENTS.md's
  "Read `docs/components/flows.md` before changing it". Nothing there says the only check of the SKILL.md's behavioural
  rules (no code, no offer, mode not switched off by chat text) is this billed run, or what the last measurement was
  (flow.md of the run: 2026-12-19, 80 replies, 1 real leak in 20 entries, before d5987f8c). The repo's pattern for such
  measurements is a paragraph in flows.md (`/fix`, `/evaluate`). The run folder `docs/features/tutor/` is to be deleted
  when the run is done (AGENTS.md "Docs"), so the number goes with it.
- Fix: add 3-4 lines to flows.md `## /tutor`: the command, that it is billed and by hand, when to rerun it (any change
  to SKILL.md's rules or the write block), and the baseline.
- Sure: medium (the doc is true; the absence is the case).

### 5. flows.md refers to "the spike" and to gaps "open with the user" without a referent (low prose)

- File: docs/components/flows.md:95-96 ("A denylist of Write, Edit and Bash let a subagent create a file in the spike
  (2026-12-14)") and :121 ("Known gaps, open with the user:").
- Breaks: the spike's notes are in `docs/features/tutor/flow.md` (untracked, deleted when the run closes), so a later
  reader cannot find it. "open with the user" reads as "start by telling the user", not "undecided, the user chooses".
- Fix: ":95-96 ... let a subagent create a file when tried on Claude Code 2.1.346 (2026-12-14)"; ":121 Known gaps, not
  decided yet:".
- Sure: medium.

### 6. GLOSSARY.md:207 describes teach's learning records as "per-lesson files" (low)

- File: GLOSSARY.md:207 ("learning record (mattpocock teach's per-lesson files)").
- Code/pack: `plugins/flows/packs/mattpocock-picks/skills/teach/LEARNING-RECORD-FORMAT.md:3` says records are numbered
  files (`./learning-records/0001-slug.md`) holding insights and prior knowledge; the lessons are `./lessons/*.html`
  (teach SKILL.md:12). So the Avoid entry names the wrong thing and the next writer cannot tell which term is retired.
- Fix: "learning record (mattpocock teach's numbered `learning-records/` files)".
- Sure: high on the facts, low on consequence.

## Claims not held (for the every-claim pass, if the user wants it)

All need a running Claude Code or a measured spike, not code in the tree. Each is backed only by
`docs/features/tutor/flow.md` (untracked), which this review did not treat as evidence.

- docs/components/flows.md:85-87 "which Claude Code registers when `/tutor` runs and drops on `/clear` or a new session".
- docs/components/flows.md:95-97 "the allowlist refused the subagent" (spike, flow.md:45-47).
- docs/components/flows.md:101-102 "Claude Code 2.1.346 has no Grep or Glob tool and searches through Bash" (flow.md:162, an init event).
- docs/components/flows.md:117-120 "has no hook until `/tutor` runs again (measured for `--continue`)".
- docs/components/flows.md:122-125 "(measured: the cp-algorithms page with its implementations)".
- docs/components/harness-compiler.md:19-20 "single-quoted so the formatter leaves it" (needs treefmt/prettier; not run).
- Plugin validator (`claude plugin validate`) on `.claude-plugin/flows`: not run (the brief forbids running `claude`).
- URLs: none added by the diff, none fetched.

## Instruction-file review (claude-md-improver, phases 1-3; proposals only, nothing applied)

### Phase 1: discovery

`./CLAUDE.md` (5 lines, imports `@AGENTS.md`; untouched by the diff) and `./AGENTS.md` (215 lines, about 2,800 words; the
diff touches it in three places: the conductor list, the `scripts/` bullet, the Multiple-agents paragraph). No
`.claude.local.md`, no nested CLAUDE.md or AGENTS.md outside the vendored packs (skipped).

### Phase 2 and 3: assessment and report

Made untrue by the diff: finding 1 above (AGENTS.md:177-178). Nothing else in AGENTS.md became false: the conductor
exception ("except `/tidy` and `/tutor`") matches flows.md:6 and the SKILL.md; "run by hand ... not part of `npm test`
(only its unit tests are)" matches `scripts/test.mjs`'s glob; the lint and scan-skills sentences still hold (lint's
`PHRASES` do not match `write-block.mjs`, and the scanner suppression exists).

#### ./CLAUDE.md

Score 80/100 (B). Short on purpose: an import plus one sentence. Commands, architecture and patterns live in AGENTS.md.
No issue the diff caused.

#### ./AGENTS.md

Score 88/100 (B+).

| Criterion            | Score | Notes                                                                                                                                             |
| -------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Commands/workflows   | 19/20 | Build, test, typecheck, Rust, release commands are exact; the tutor leak test has a name and "by hand" but no command line or trigger (finding 4) |
| Architecture clarity | 19/20 | The layout is a bullet per plugin and tool; the tutor hook has one clause in "Multiple agents" and none in Layout                                 |
| Non-obvious patterns | 14/15 | Strong (GIT_* leak, worktree CARGO_TARGET_DIR, Windows symlinks); the skill-hook form is missing from the hooks paragraph (finding 1)             |
| Conciseness          | 10/15 | Long single bullets (the Layout block and "Checks" bullets run 4-8 lines each)                                                                    |
| Currency             | 13/15 | One drift from this diff (finding 1); the rest read current                                                                                       |
| Actionability        | 13/15 | Mostly copy-pasteable; the leak-test bullet is not                                                                                                |

Proposed edits (not applied):

1. AGENTS.md:177-178, after "...a neutral `hooks/hooks.json` (events such as ...)": add "A flows skill can carry its own
   hook in its SKILL.md frontmatter instead (`docs/components/harness-compiler.md`)." Then the sentence at 181-183 reads
   as the one exception it is.
2. AGENTS.md:69-71, replace the leak-test clause with: "`tutor-leaks.mjs`, run by hand (`node scripts/tutor-leaks.mjs`,
   after `npm run build:harnesses`): billed, needs a login, not part of `npm test` (only its unit tests are); rerun it
   after changing /tutor's SKILL.md or write block (`docs/components/flows.md`)." One line more, and it gives the
   trigger that finding 4 found missing.
3. No new gotchas to add: the `//` / `\\` and symlink rules are in flows.md, where a change to `write-block.mjs` is read.
