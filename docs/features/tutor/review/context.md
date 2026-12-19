# Review context (shared by every lens)

- Repository worktree: `/home/deadmade/projects/dead-claude-skills/.worktrees/tutor` (branch `tutor`, HEAD `d5987f8c`).
  Run every command with that folder as its working directory (`git -C <worktree>` or `cd <worktree> && ...`).
- The diff: `git diff 559c7380` (559c7380 is the merge-base with `origin/main`; nothing tracked is uncommitted).
  The untracked folder `docs/features/tutor/` is the build run's working files, not code under review.
- Files changed (23):
  .github/skill-scanner.yaml, AGENTS.md, GLOSSARY.md, docs/components/flows.md, docs/components/harness-compiler.md,
  plugins/flows/README.md, plugins/flows/skills/tutor/SKILL.md, plugins/flows/skills/tutor/scripts/write-block.mjs,
  plugins/flows/skills/tutor/tests/fixtures/pretooluse-{bash,record,write}.json,
  plugins/flows/skills/tutor/tests/write-block.test.mjs, scripts/tutor-leaks.mjs, scripts/tutor-leaks.test.mjs,
  tools/harness-compiler/src/emit/build.ts, tools/harness-compiler/src/targets/{claude-code,codex,hooks,target}.ts,
  tools/harness-compiler/src/templates/hosts/{claude-code,codex}.ts,
  tools/harness-compiler/test/{build,hooks}.test.ts
- Intent: the approved spec `docs/features/tutor/spec.md` and plan `docs/features/tutor/plan.md` (in the worktree).
  In short: `/tutor` is a flows conductor that turns a session into a teacher that never writes the learner's work;
  on Claude Code a skill-scoped PreToolUse hook (`write-block.mjs`) blocks writes except to `TUTOR.md`; Codex drops
  the hook. The harness compiler learned to build a neutral skill `hooks:` frontmatter line into Claude Code's
  native skill hooks. `scripts/tutor-leaks.mjs` is a billed, hand-run leak test.
- Standards: `AGENTS.md` (root; `CLAUDE.md` imports it). Changed folders have no other instruction files.
- `<packs>` = `/home/deadmade/.claude/plugins/cache/dead-claude-skills/flows/0.6.92/packs`.
- Tools on this machine: node 26 is `/nix/store/033czn1118y9p607y3fhvpmzyp0w0rm4-nodejs-26.14.0/bin/node`
  (or `nix develop -c <cmd>` from the worktree root). Tests: `node --test <file>`; the harness-compiler tests run with
  `nix develop -c npm test --workspace=@dead-claude-skills/harness-compiler` or similar. `rg` may be missing: use
  `grep -rn`. Do not run `npm test` or `npm run build:harnesses` (another process may be building); do not edit any
  tracked file; do not run `claude` (billed).
- Latest full-suite run (`npm test` on d5987f8c): 765 pass, 1 fail (a bpmn test "a broken browser", pre-existing:
  fails identically on 559c7380), 4 skipped. `npm run typecheck` green. The skill scanner green.

Write your findings to the file your brief names, then reply with at most 15 lines: the count and a one-line
summary per finding.
