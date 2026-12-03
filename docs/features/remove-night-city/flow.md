---
flow: feature
phase: finish
now: Waiting for you: pick how the branch ends.
---

# Remove Night City: flow

<!-- Slug renamed from remove-custom-theming at plan review round 1 (F4), 2026-12-03. -->

## Request

Hey, lets pls remove most of the custom theming. Im not really happy with it and or just dont use it in general since I mostly now run t3code

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md) (builder check 2026-12-03: 3 questions; 1 answered by measurement, 1 my call, 1 the owner's)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary:

## Gates

- Gate 1, spec approved: 2026-12-03. Reopened 2026-12-03: plan review F1-F3 changed goal 6/7 (ccstatusline config
  left alone; Codex line first, then file; writeAtomic keeps modes) and dropped the unreachable `env`-empty clause;
  the owner picked each change at the review, approval of the revised spec is asked at Gate 2. Approved again
  2026-12-03, with Gate 2.
- Gate 2, plan approved: 2026-12-03, execution: subagent-driven
- Gate 3, review-code: report: 2026-12-03 (Picks: 1-6, all)
- Gate 4, decide: 2026-12-03 (a-e confirmed, f follow-up, skipped rows accepted)

## Skipped

- Rust suite (`cargo test/clippy/fmt`): not run, no cargo on this machine; the branch touches no Rust.
- Windows: the win32-only tests and the Windows `writeAtomic` mode behaviour were not run (Linux only).
- /review-code correctness lens: the built-in `code-review` didn't run (untracked run folder); the neutral brief ran.
- `nix flake check`: not run (fails in the pre-commit derivation on main too).
- All four accepted by the owner at the Decide gate, 2026-12-03.

## Grounding

Local `main` is 44 commits behind `origin/main` (6b36ede1); grounding reads a detached checkout of `origin/main`.
No ADR covers Night City; GLOSSARY.md mentions it at line 45 (dead-skills) and 226 (the rendered Claude theme).

Inventory (Explore agent, read not run; paths on origin/main):

- **Theme + compiler**: `plugins/default/themes/palette.json`, `plugin.json:12-17` `themes`; compiler
  `transforms/themes.ts`, `test/themes.test.ts`, `emit/build.ts`, `targets/{target,claude-code,codex}.ts`,
  `templates/skills.ts:5-18` (`setup-night-city`), `templates/codex.ts:48`, `model.ts`, `load.ts`,
  `schema/manifest.ts`. No other plugin declares `themes`.
- **UI mod**: `hooks/register.tsx`, `background.ts`, `words.ts`, their two tests, `plugin.json:19-25` `extensions`,
  `plugins/default/tsconfig.json`, `lint-allowlist.json:13-16`. All of it is flavour. md-pane is gone on origin/main,
  so after this nothing uses the compiler's ui-mod `extensions` support either.
- **Onibi**: `assets/mascot*.png`, `icon.png` (notification icon; `catalog.json:5` resource), `scripts/draw-mascot.mjs`
  - test; root `README.md:3` banner.
- **Notifications**: `hooks/lib.mjs` (+test), the four notification entries in `hooks/hooks.json`, `icon.png`;
  installer `settings.ts:135` forces `preferredNotifChannel: notifications_disabled` so Claude's own doesn't double up.
- **Installer**: keep `ui/view.ts:49-68` `NIGHT_CITY` + `paint` (a copied subset, not read from palette.json).
  Remove `steps/ccstatusline.ts`, `assets/ccstatusline*.json`, its toggle (`options.ts`, `install.ts`, `binaries.ts:19`,
  `settings.ts:27-34,59-60,159-160`); `settings.ts:117-119` highlighting off, `:130` truecolor, `:132-133` theme-id
  migration; Codex `steps/codex.ts:300-308` + `system/harness-setup.ts:23-47` `installCodexTheme`.
- **Docs/tests**: README.md, AGENTS.md, CLAUDE.md:5-7, GLOSSARY.md, THIRD_PARTY.md:136-141 (ccthemes),
  `docs/components/night-city.md`, plugin README, `scripts/repo-facts.test.mjs:43-65` (palette ↔ view.ts drift check).
- **Existing installs keep**: `theme: custom:dead-skills:night-city`, `syntaxHighlightingDisabled`, the truecolor env,
  `preferredNotifChannel`, `~/.config/ccstatusline/settings.json`, `$CODEX_HOME/themes/night-city.tmTheme`. No receipt
  records which of these the installer set. Retirement patterns exist: `mergeSettings` migrations, marker-matched
  deletes (`install.ts:114-117`), `steps/leftovers.ts`, `ccstatusline.ts:26` `isShipped`.
- Reverses a stated requirement: `harness-independent-plugins/spec.md` "Preserve Night City in both".

## Prior art

[prior-art.md](prior-art.md). Source check: 15 confirmed, 3 partly supported, 1 not supported, 0 couldn't open;
corrected in place. Key facts: a stale `custom:` id renders as plain `dark` in Claude Code 2.1.334 (binary strings,
TUI not run); Codex warns "Theme not found" each start and falls back to catppuccin; deleting `theme` from
settings.json can resurface an older `theme` in `~/.claude.json`. Approaches: A reset only what we provably wrote;
B leave settings alone; C remap the id to a built-in; D stub theme (buys nothing). No project retires a
plugin theme plus installer settings in one step.

## Findings

Baseline 2026-12-03 in the worktree at 6b36ede1: `npm test` exit 0 (repo, node, mods passed; rust NOT RUN, no
cargo on PATH), `npm run typecheck` exit 0.

## Options

### What stays

Picked: only the installer's colours, exactly as they are (Night City palette). Everything else goes: the theme
(Claude and Codex), the UI mod, `setup-night-city`, the ccstatusline toggle, `syntaxHighlightingDisabled` and
`CLAUDE_CODE_TMUX_TRUECOLOR`, Onibi, and the notifications.
Offered (multi-select, keep): notifications with plain wording; ccstatusline with a plain config; highlighting off +
truecolor; installer colours. User, 2026-12-03: "keep the installer coulours as they are. Remove the rest".

### Claude Code's own notifications

Picked: the installer stops writing `preferredNotifChannel`, and removes it on existing machines only while it still
reads `notifications_disabled`.
Offered: keep forcing it off; stop setting it but leave the old value. Recommended the pick: without ours, forcing
Claude's off leaves no notification at all.

### Existing installs

Picked: A, clean up what we provably wrote (theme id, highlighting off, truecolor env, our exact ccstatusline status
line and a shipped-identical config, the Codex `.tmTheme`).
Offered: B leave settings alone (smallest); C remap the theme id to a built-in. Recommended A: the owner's machines
end up matching the repo, reusing existing paths.

### Codex theme leftovers

Picked: delete `night-city.tmTheme` (regular file only) and remove the exact `theme = "night-city"` line from
`config.toml`'s `[tui]`.
Offered: delete only when unselected; delete the file regardless. Raised by the builder check; the owner's own
`config.toml` selects it (measured).

### Compiler theme and ui-mod support

Picked: remove both (`themes` and the `extensions` ui-mod plumbing, with their tests and allowlist entry).
Offered: remove themes, keep mods; keep both unused. Recommended the pick: no consumer left; git history keeps them.

## Plan review

### Round 1 (2026-12-03)

Reviewers (fresh, one workflow): correctness (fable), fit (opus), simpler (sonnet), naming (sonnet). No blocking;
none dropped. Merged findings and decisions:

- F1 should-fix, ccstatusline config delete not tied to whose status line runs (correctness 1, simpler 1, fit 6):
  owner picked A, drop the delete; `isShipped`, both assets and `cleanCcstatuslineLeftovers` go. Reverses grill Q2.
- F2 should-fix, Codex file and line can end up out of step; half state on error; differing file deleted
  (correctness 2/5/8, fit 4/8, simpler 4): owner picked A, line first, then the file only while nothing names
  `night-city`, else a hint.
- F3 should-fix, `writeAtomic` widens `config.toml` to 0644 (correctness 4; owner's file measured 0600): owner picked
  A, fix `writeAtomic`.
- F4 naming/shape (naming 1/2/5, simpler 5): owner said yes to slug `remove-night-city`, `withoutNightCityTheme`,
  `cleanCodexNightCity`, and merging Tasks 3+4.
- Applied without a decision (mechanical): CRLF last line drops its line break (fit 1, correctness 6, simpler 2);
  door test needs a test file and a new title (fit 2, naming 7); `build.test.ts` keeps only-claude's manifest
  (fit 3); keep `packaged` in `steps/codex.ts` (fit 5); inline `isOurStatusLine` (simpler 3); no `~/.codex` paths in
  the plugin README (fit 10).
- Consider, accepted as known limits (shown to the owner, default accept, recorded in spec goal 7): symlinked
  `settings.json` gets no list (correctness 3, fit 7); value-keyed deletes run forever (correctness 9); multi-line
  TOML strings (correctness 7). Moot after F1: leftovers.ts scope and "fingerprints" wording (fit 9, naming 3/4/6).

Fix check (opus, fresh): all 10 round-1 edits PASS; it found 2 new problems (Task 2 Step 4's grep rule stops early;
`isShipped` import left in the test) and 3 nits, all applied.

Fresh eyes (fable and sonnet, fresh; the plan's shape had changed): one applied Tasks 1-4 to a copy and ran them:
each task green, coverage 89.45% against the 85% floor (measured). No blocking.

- S1 should-fix, `.tmTheme` kept forever when a Codex project path contains `night-city` (run): owner picked A,
  match only the quoted whole value `(["'])night-city\1`.
- S2 should-fix, a cleanup throw aborts `applyCodex` before `save(true)` (run, `chmod 555`): owner picked A, catch,
  record one failures line, go on.
- Applied without a decision: the door test is green first; the `modules` check reads `hooks/hooks.json`;
  `view.test.ts` quoted keys and the :140 regex; the `settings.test.ts:33` assert; `asset`/`ASSETS` deleted from
  `context.ts`; a dangling `config.toml` symlink; the temp file created with its mode; the Codex screen's "Claude UI
  features" text; README "Status lines"; the `installer.md` assets wording; the full lint list; the spec pictures.
- Accepted known limit: the Codex cleanup runs only when the Codex step runs (recorded in spec goal 7).

Fix check S1/S2 (opus, fresh): S1 PASS (regex run on 6 inputs). S2 FAIL: `removeAll` returns its errors instead of
throwing. Edited to a plain `rmSync` after the `lstat` check, with a portable trigger (a directory at `writeAtomic`'s
temp path). Re-check (opus, fresh): S2 PASS, with `EISDIR` thrown at once and no retry loop (run as uid 1000).
Remaining minor, accepted: when the line edit succeeds and the file delete then throws, the summary shows only the
failure.

## Tasks

Worktree `.claude/worktrees/remove-night-city`, branch `remove-night-city` from origin/main 6b36ede1. SDD ledger:
`.superpowers/sdd/plan/progress.md` (git-ignored).

- Task 1: base 6b36ede1, untracked at start: docs/features/remove-night-city/ (run folder). Done: 0b530f31 +
  56900ec6. Files check: 8 listed files, adds match, 425 lines (limit 440). Review: spec ✅, Approved, 4 Minor (1
  fixed: stale header comment; 3 accepted).
- Task 2: base 56900ec6, untracked at start: docs/features/remove-night-city/ (run folder). Done: e2e873ba. Files
  check: 11 listed files, adds none, 485 lines (limit 500; 233 are the two asset JSONs). Review: spec ✅, Approved,
  2 Minor (view.ts comment true after Task 3; a pre-existing unused import, left).
- Task 3: base e2e873ba, untracked at start: docs/features/remove-night-city/ (run folder). Done: 0c901eb1 +
  7d813cd9. Files check: 28 listed files, adds none, 987 lines (limit 1780). Review: spec ✅, Approved, 4 Minor (2
  fixed, see Rulings; 2 no action).
- Task 4: base 7d813cd9, untracked at start: docs/features/remove-night-city/ (run folder). Done: b07a347b. Files
  check: 16 listed files, adds none, 988 lines (limit 1980). Review: spec ✅, Approved, 4 Minor accepted (one
  unlisted `run.mjs` simplification, shown neutral).
- Task 5: base b07a347b, untracked at start: docs/features/remove-night-city/ (run folder). Done: a0bbc62a +
  71614b81. Files check: 10 listed files, adds none, 228 lines (limit 400). Review: spec ✅, Approved, 5 Minor (3
  precision fixes in 71614b81; 2 left: a true superpowers/ponytail note kept in the plugin README, the general
  "Native extension" glossary entry).
- Final review (fable, whole branch 6b36ede1..71614b81): Ready to merge: Yes; 0 Critical, 0 Important, 6 Minor.
  Fixed in f893752f: `writeAtomic` keeps modes only for regular files (lstat); plainer kept-file hint; the Codex
  cleanup runs before the MCP setup. Minor 3 (name-keyed `.tmTheme` delete) recorded as a known limit in spec goal 7;
  Minors 5-6 no action. Re-review of the fix range (opus): all 3 fixed, no new issues, Approved. Ledger triage: nothing
  to fix before merge.
- Fix 1-6 (review-code picks): base f893752f, untracked at start: docs/features/remove-night-city/ (run folder),
  docs/audits/2026-12-03-review-remove-night-city.md.
- Full suite at f893752f: `npm test` exit 0 (repo, node passed; rust NOT RUN, no cargo), `npm run typecheck` exit 0.

## Rulings

- 2026-12-03, Task 3 review: removed `Target.label` (compiler-internal; its only reader was the removed ui-mod
  warning) and `scripts/test.mjs`'s `{ list, run }` command shape (only the mods suite made one) in 7d813cd9. Not a
  deviation: no user-facing interface, and the plan's "no option nobody sets" covers it. Cheap to undo (git revert). Confirmed.
- 2026-12-03, pre-flight: Task 5's README line numbers were origin/main's and shift after Task 4's banner removal;
  the implementer found sentences by text — a wrong line edited would show in review (it didn't). Confirmed.
- 2026-12-03, Tasks 1-5: accepted task-review Minors without fixing (wider lstat→rmSync window with the same safety;
  a test temp-dir leak like its neighbour; a pre-existing unused import; door test ignores the node run's status;
  `handlers` kept as an allow-list as the plan says; a duplicated unknown-handler test; a stale `stop_hook_active` in
  one payload) — each cosmetic or plan-mandated, confirmed by the final review's triage — cost if wrong: small test
  tidy-ups later. Confirmed.
- 2026-12-03, Task 4: kept the implementer's unlisted `args[5] === 'rules'` removal in `run.mjs` — `run.mjs:69`
  already rejects every other handler, shown by the reviewer — cost if wrong: a second handler added later would also
  run the rules unless it adds its own dispatch. Confirmed.
- 2026-12-03, final review: moved the Codex cleanup ahead of the MCP setup in `steps/codex.ts` (f893752f), against
  the plan's placement after it — a failed download or a symlinked Azure config no longer skips the cleanup; no
  interface changed — cost if wrong: cleanup lines now print before MCP output; a revert restores the old order. Confirmed.

## Parking lot

- (/learn) `plugins/flows/skills/build-feature/SKILL.md` (and the shared rule in `plugins/flows/steps/`): Phase 7's
  `/review-code branch` can never use the built-in `code-review` for its correctness lens, because the run folder
  `docs/features/<slug>/` is always untracked at that point and the rule requires "nothing uncommitted or untracked";
  it falls back to the neutral brief every time. Fix: exclude the run's own folder (and its audit file) from that
  condition. Build through superpowers `writing-skills`. Pick: follow-up.

## Deviations

## Walkthrough

| goal                          | plan task | file:line                                                                                                                | test                                                                                                                                                            |
| ----------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Theme gone                  | 3         | `plugins/default/plugin.json` (no `themes`); `themes/` deleted                                                           | `harness-compiler/test/schema.test.ts:20` (stray `themes` rejected); built tree checked by Task 3 review                                                        |
| 2 UI mod gone                 | 3         | `hooks/` holds `hooks.json`, `rules.mjs` only; `targets/claude-code.ts` (no `modules`)                                   | `schema.test.ts:20` (stray `extensions`); `build.test.ts:42`                                                                                                    |
| 3 Onibi gone                  | 4         | `README.md` banner, `assets/`, `icon.png`, `scripts/draw-mascot.mjs` deleted; `catalog.json:5`                           | `scripts/ci-changes.test.mjs` (pairs updated); build check                                                                                                      |
| 4 Notifications gone          | 4         | `plugins/default/hooks/hooks.json:5` (only `session.started`); `runtime/run.mjs:10`                                      | `runtime.test.mjs:80` (`notifications` → Unknown handler, :113)                                                                                                 |
| 5 Compiler support removed    | 3         | `schema/manifest.ts:15` `FIELDS`; `model.ts`, `emit/build.ts`, `targets/*`, `templates/skills.ts`                        | `schema.test.ts:20`; `build.test.ts:42`; `scripts/test.test.mjs` door test                                                                                      |
| 6 Installer stops writing     | 2         | `core/settings.ts:99` `mergeSettings`; `core/options.ts:75`; ccstatusline step/assets deleted                            | `core/settings.test.ts:64` (`mergeSettings({}, {})` writes none)                                                                                                |
| 7 Cleanup of what it wrote    | 1, 2      | `core/settings.ts:103-107`; `core/codex.ts:84`; `system/harness-setup.ts:27`; `steps/codex.ts:236`; `system/files.ts:34` | `settings.test.ts:64`; `codex.test.ts:46-55`; `harness-setup.test.ts:34-168`; `steps/codex.test.ts` (rerun, failure line, before MCP setup); `files.test.ts:90` |
| 8 Installer colours unchanged | —         | `ui/view.ts:50` `NIGHT_CITY`, `:62` `paint` (only the comment above changed)                                             | `ui/view.test.ts:283`                                                                                                                                           |
| 9 Docs true to the code       | 5         | README, AGENTS, CLAUDE, GLOSSARY, THIRD_PARTY, `docs/components/installer.md:42-54`, plugin README                       | `harness-compiler lint`; Task 5 review grep                                                                                                                     |

No goal without code, no code without a goal. Extra code outside the plan's lists, each a Ruling: 7d813cd9
(`Target.label`, `{ list, run }`), the `run.mjs` `args[5]` check (Task 4), the cleanup's new position (f893752f).

## Review

/review-code branch (inline, stopped after its Phase 6): Verdict `ready` (0 to fix before merge). 6 low findings, all
picked at Gate 3 and fixed (uncommitted, in the working tree); fix check 6 PASS; 3 dropped. Audit:
[docs/audits/2026-12-03-review-remove-night-city.md](../../audits/2026-12-03-review-remove-night-city.md). Lenses:
correctness (neutral brief: untracked run folder), lean, tests, docs, security+risk (one agent), naming ×3 (one agent).
Checks after the fixes: `npm test` exit 0 (repo, node passed; rust NOT RUN, no cargo), `npm run typecheck` exit 0,
`harness-compiler lint` passes.

## Learned

- AGENTS.md (Checks, Windows EPERM line): no longer keeps a count of the symlink tests; this branch made the old count
  wrong and review finding 2 had to fix it. Structural over a number someone must keep in step.
- Memory `worktree-guard-plain-commands`: an env-var prefix before git is refused too; plain `git commit` works.
- Parking lot: build-feature's Phase 7 never gets the built-in `code-review` (untracked run folder).

## Run verdict

Worked as a whole: yes; clean: yes (the owner, 2026-12-03).
