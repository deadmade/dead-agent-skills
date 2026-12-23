# How a conductor reaches the diagrams plugin's skills, in four harnesses

Taken 2026-12-23, Linux. Claude Code 2.1.353, Codex 0.179.0, Antigravity (`agy`) 1.5.13, opencode 1.19.6 (installed
from npm into my scratch folder, because it is not on this machine's PATH). Labels: **measured** = I ran it.
**verified** = read at file:line. **inferred** = my conclusion. No paid model was called: every harness ran against a
fake model in a temporary home, with a temporary config folder. The repository's folder is unchanged except this file.

## Where the throwaway code is

`S` = `/tmp/claude-1000/-home-t3--t3-worktrees-dead-agent-skills-t3-cea9f980-53278a0afe1b6f73/2c6d8a41-7b0e-4711-a2f2-1b18c81cb6b7/scratchpad/names`

- `S/repo/`: a copy of the repository with a stub plugin `plugins/shared/diagrams` (skills `pages` and `bpmn`, a
  `lib/` folder, a catalog entry), the proposed wording below, and `plugins/flows/skills/diagrams` deleted. It is
  built there. This is a probe, not the product.
- `S/probe.mjs`: starts a fake model, installs the built packages into a temporary home, runs Codex, Antigravity or
  opencode once, and saves what the harness sent (`S/out/*.json`). Modelled on `scripts/check-harnesses.mjs`.
- `S/fake-anthropic.mjs`: the same for Claude Code (`ANTHROPIC_BASE_URL`, a temporary `CLAUDE_CONFIG_DIR`).
- `S/glance-copy.mjs`: sketch of option (a) for glance.
- `S/oc-install/`: opencode 1.19.6.

## 1. What each harness gives a skill, and its folder

The probe skill `diagrams/skills/pages/SKILL.md` had `${PLUGIN_ROOT}` in its body. The build turned it into:

| Harness     | `${PLUGIN_ROOT}` in a SKILL.md becomes                                                           | Label              |
| ----------- | ------------------------------------------------------------------------------------------------ | ------------------ |
| Claude Code | `${CLAUDE_PLUGIN_ROOT}`, which Claude Code fills with an absolute path                           | measured           |
| Codex       | `../..`, relative to the SKILL.md's folder (`posix.relative`, `targets/codex-antigravity.ts:80`) | measured, verified |
| Antigravity | the same `../..`                                                                                 | measured           |
| opencode    | the same `../..` (it reads the Codex/Antigravity build)                                          | measured           |

How the agent learns the skill's own folder:

| Harness     | Skill list the model sees                                                                | When the skill is loaded                                                                                                                                                                                            |
| ----------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude Code | `- diagrams:pages: <description>` (no path)                                              | The Skill tool returns `Base directory for this skill: <abs>/skills/pages` first, then the body, with `${CLAUDE_PLUGIN_ROOT}` and `${CLAUDE_SKILL_DIR}` filled in. Measured, both when a conductor ran and without. |
| Codex       | `- diagrams:pages: (file: r2/pages/SKILL.md)` and a roots table with absolute paths      | No skill tool. A `$diagrams:pages` mention injects `<skill><name>…</name><path><abs>/skills/pages/SKILL.md</path>` and the body. Otherwise the model opens the listed file. Measured.                               |
| Antigravity | `- pages (<abs>/plugins/diagrams/skills/pages/SKILL.md): <description>` (bare name)      | `/diagrams:pages` injects the body with **no path**. The path is then only in the system prompt's list. Measured. No skill tool; tools are `read_file`, `run_command` and others.                                   |
| opencode    | `<skill><name>pages</name>…<location><abs>/skills/pages/SKILL.md</location>` (bare name) | The `skill` tool takes `name: "pages"` and returns the body, then `Base directory for this skill: <abs>` and "Relative paths in this skill (e.g., scripts/) are relative to this base directory." Measured.         |

Other facts, all measured:

- Claude Code, a reference file the agent opens with Read (`references/ref.md`) keeps `${CLAUDE_PLUGIN_ROOT}` as
  literal text. Only the SKILL.md body is filled in. In Codex and Antigravity the same token in that file becomes
  `../../..`, which is right for that file. So no command may rest on the variable inside a reference file.
- `${CLAUDE_SKILL_DIR}` is left as it is in Codex, Antigravity and opencode, and `lint` bans Claude names in
  `plugins/` anyway (verified, `lint.ts:17` for the phrase list; AGENTS.md, "Neutral sources").
- Codex and Antigravity both install the whole plugin folder, so `lib/lib.json` beside `skills/` is there
  (`.codex/plugins/cache/dead-agent-skills/diagrams/0.6.96/lib/lib.json`, `.gemini/config/plugins/diagrams/lib/lib.json`).
  opencode reads the built folder directly. Claude Code copies the plugin folder.
- Claude Code installs a dependency by itself: `claude plugin install flows@<marketplace>` printed "+ 3
  dependencies: dead-skills, diagrams, web-mcp" once flows listed `diagrams`. A conductor then reached the skill:
  `diagrams:pages` was in its skill list, the user-only `flows:design-feature` was not, and the Skill tool loaded it.
  (The marketplace was a renamed copy, because this machine's managed settings pin the name `dead-claude-skills`.)
- Codex and Antigravity manifests carry no dependencies (verified in refuted.md). `codex plugin add
diagrams@dead-agent-skills` and `agy plugin install <folder>` each installed the stub (measured). The README must
  name the plugin for both (spec R1).
- opencode lists the plugin's skills by itself: `opencodeSettings` puts every shipped plugin's `skills` folder into
  the config, and plugins outside `plugins/opt-in/` count as shipped (verified, `emit/opencode.ts:19,45`). `opencode
debug skill` showed `pages` and `bpmn` from `.../plugins/diagrams/skills/` (measured).

## 2. How flows names an installed skill today

- `steps/run-rules.toml`, "Loading skills": "**Installed skills:** the host's skill tool, else read their SKILL.md.
  Never guess plugin-cache paths." and "Resolve resource paths relative to their containing document, never the shell
  working directory." (verified). Packs are read by path from `<flow-root>/packs`.
- Nothing in flows loads another plugin's skill by name today. `dead-skills:context7` and `web-mcp:search` are MCP
  tools (verified: `uses` lines and `tokens` in `hosts/claude-code.ts`). `flows:diagrams` is flows' own skill, read by
  path in `gate.toml:16` (verified). So this is the first cross-plugin skill, and the first one a user may not have.
- `hosts/claude-code.ts` has no token for a skill tool, and `CLAUDE_ONLY` in `compose.ts` bans the phrase "the Skill
  tool" in steps (verified). The wording has to say "load", which `run-rules` already defines.
- `compose.ts` only composes flows (`build.ts`: `plugin.name === 'flows'`), so checks 5 to 8 see only flows' files
  (verified). They do not look at a `node` command or a `<skill-dir>` path in the diagrams plugin's SKILL.md.
- Check 5 (`checkBuilt`) fails a `node` command in a flows file whose path is not under `<flow-root>` or `<skill-dir>`,
  and fails any backticked `<flow-root>/…` path that does not resolve (verified, `compose.ts:406-421`). So after the
  move, gate.toml and the design-feature text must not hold a `node` line for the pages scripts or a `<flow-root>`
  path into them. Measured: with the wording below the build raised no problem.

## 3. Names

Candidates `diagrams:bpmn` and `diagrams:pages`.

- No skill, folder or `name:` called `pages` or `bpmn` exists besides the one `bpmn` that moves (measured with
  grep over `plugins/`; the vendored packs have one duplicate, `teach`, and packs are never loaded as skills). Claude
  Code and Codex show `diagrams:pages`, so no clash is possible there.
- Antigravity and opencode list skills by the bare name (`pages`, `bpmn`), so a name must stand alone there.
  csharp-skills already has `web`, `build`, `core`, `data`, `desktop`, `testing` (measured in `.agents/plugins`), so
  the bare namespace is shared and crowded. `pages` alone says little. Its description must start with what it is
  (spec and plan pages of the diagrams plugin). That is the only thing a model has to match on in those two harnesses.
- Two skills with one bare name: opencode keeps one silently. With `dead-skills/bpmn` and `diagrams/bpmn` both
  built, `opencode debug skill` listed `bpmn` once, from `diagrams` (measured). Antigravity listed both (measured).
  This is only a problem while an old and a new install sit side by side. The plan removes bpmn from dead-skills.
- opencode's `skill` tool refuses `diagrams:pages`: `Skill "diagrams:pages" not found. Available skills: …, pages, …`
  (measured). Claude Code accepts the bare `pages` when it is the only one (`Launching skill: pages`, measured).
  So the text should carry both forms: `pages` (`diagrams:pages`). The refusal also lists the right name, so a model
  recovers (inferred).
- Commands: opencode makes a command only for a conductor (verified, `emit/opencode.ts:35`), so `pages` and `bpmn`
  get none. In Claude Code they are `/diagrams:pages` and `/diagrams:bpmn`. The old `/flows:diagrams` and
  `/dead-skills:bpmn` go away: the README should say so.
- `scripts/flows-uses.test.mjs:63-66` (names `diagrams` as the one non-conductor) and `.github/skill-scanner.yaml:35-55`
  (`skills: [diagrams]`) hold the old name (verified). `flows-uses.mjs:19,56` comment on it.

## 4. The wording

Measured on `S/repo`: `harness-compiler build` prints no problem, `scripts/flows-uses.mjs` rewrites flows'
dependencies to `["dead-skills", "diagrams", "web-mcp"]` and the README tree gets `├ diagrams: pages`, `check-repo`
passes, and the harness-compiler tests pass (86). design-feature's SKILL.md is **19,536** characters. The limit is
19,545 (`LIMITS` in `compose.ts`), so there are 9 left. Before: 19,518. Nothing longer fits without a cut.

**steps/gate.toml**, `uses = ["diagrams:pages"]`, and the last bullet:

```text
- Before a gate shows a spec or a plan, load `pages` (`diagrams:pages`) and follow it; the gate shows its page beside
  the usual summary.
```

(The probe's line was 121 characters; this wrap is 118 on the first line.) It names no path and no `node` line, so
check 5 has nothing to resolve. `uses` check 7 finds `pages`. `pages` is a plain word, so `SHORT_NAMES` could take it
to force the full id; the id is in the text anyway (inferred).

**design-feature SKILL.md:49**: `its gates show the diagrams page.` becomes `its gates show the document page.`
Same length. The pages skill must then call its two outputs "the gate page" and "the document page".

**design-feature SKILL.md:64**: `take the forms in` + `` `<flow-root>/skills/diagrams/references/gate-page.md` `` becomes
`` `references/gate-page.md` of `diagrams:pages` ``. It is a backticked path without `<flow-root>`, so check 5 skips
it, and it is not a Markdown link, so the link check skips it. Phase 1 runs before any gate, so the agent has to load
the skill to read it. I could not add "(load it first)": it would put the file over the limit by 8 (19,553 against
19,545, inferred by adding 17 to the measured 19,536). run-rules' "Installed skills" already says how to load (inferred).

**references/evaluate.md**: its only mention is "build the gate page (gate 2)" at line 17, with no path (verified).
It needs no change. If you want the name there, `build the gate page (gate 2, `pages`)` costs nothing, because this
file is not counted in design-feature's limit (verified, `LIMITS` has only the SKILL.md).

**steps/missing-piece.toml**, one bullet before the stack-skill bullet:

```text
- `diagrams:pages`: the document as text, no page
```

It sits under "Say which plugin provides it, then use the fallback:", so the plugin is named by the id (spec R6).
Measured: the build accepts it.

**plugins/shared/diagrams/skills/pages/SKILL.md**, a section near the top, neutral (no harness name, no variable):

```text
## Where its files are

`<skill-dir>` below is the folder this SKILL.md sits in; it holds `scripts/` and `references/`. The host gives its full
path when it loads the skill (a "Base directory" line or the path in the skill list): use that, never the working
directory, for every `<skill-dir>/…` path. The scripts find their libraries themselves. Run them from the repository,
because the checker compares file maps with the files there:

`node "<skill-dir>/scripts/check.mjs" "<doc>"`
```

Same section in `bpmn` for `draw.mjs` (today `bpmn/SKILL.md:60` writes `<skill-folder>`, which nothing defines).
`references/gate-page.md` line 16 becomes `node "<skill-dir>/scripts/gate-page.mjs" …`, and its line 4 stops naming
`<flow-root>/skills/diagrams/SKILL.md`. Why words and not `${PLUGIN_ROOT}`: in Claude Code only the SKILL.md body is
filled in (section 1), the other three give `../..` relative to the file, and the checker must run in the repository,
so the agent cannot `cd` into the skill. The folder is delivered in all four (section 1, measured), but Antigravity's
slash form omits it and Codex and Antigravity have no "base directory" line, so the sentence names both places.

Not proven: that a real model joins the folder to the path. Only the information is shown to be there (inferred).
The run-rules sentence "Resolve resource paths relative to their containing document" is already what packs rely on.

## 5. What check-harnesses proves today, and what it does not

- `docs/components/ci.md:47-52` and `scripts/check-harnesses.mjs` (verified): every Tuesday and on demand, in Codex,
  opencode and Antigravity: each plugin installs, a prompt reaches a fake model, every non-conductor skill of every
  plugin is **listed** in that harness's format, no conductor is offered, the rules arrive, the web tools exist, the
  flow `fix` arrives whole. `skillsOf` reads every plugin, so `pages` and `bpmn` join the list check by themselves:
  `\n- diagrams:pages: ` (Codex), `<name>pages</name>` (opencode), `/plugins/diagrams/skills/pages/SKILL.md)`
  (Antigravity). I saw those exact strings in the requests (measured).
- Claude Code has no such run. `test.yml` runs `claude plugin validate` when `claude` exists (verified in AGENTS.md).
- **Not proven anywhere:** that one plugin's conductor loads another plugin's skill, that a skill's folder is known,
  that a dependency is installed. This spike shows the first two for the listing and the folder, and the third for
  Claude Code only.
- Smallest addition (inferred, not written): in the build or `check-repo`, for each non-flows plugin's SKILL.md and
  references, fail a `<skill-dir>/…` path or a `node` script that does not exist in the built folder. It is a
  few lines, and is the one check that stops the moved scripts from breaking quietly. In `check-harnesses.mjs`,
  nothing needs to change for listing.
- Measured difference: `opencode run --standalone` (what `check-harnesses.mjs` passes) printed the help and exited 1
  on opencode 1.19.6, and its provider name `@opencode/ai/providers/openai-compatible` failed with "Failed to
  initialize provider" (I used `@ai-sdk/openai-compatible`, which opencode downloaded). CI installs the newest
  opencode, so this only says the script is tied to a newer one. I did not check which.

## 6. glance.mjs for the pages skill

Facts (verified): `plugins/flows/scripts/glance.mjs` is 300 lines, 11,030 bytes, with no import but `node:fs` and
`node:url`. The parser (helpers, `parse`, `layers`) is lines 1 to 206; the drawing, `run` and the command line are lines
207 to 300. `check.mjs:13` and `gate-page.mjs:18` import `parse` and `layers` by a relative path. Conductors run it by
path (`steps/plan-check.toml:3,9`). `flows/tests/glance.test.mjs` imports `../scripts/glance.mjs` and runs it as a
command, and `check.test.mjs:198-199` copies it into a temporary tree. Two plugins cannot share a folder at run time
(measured earlier, refuted.md), so the pages skill needs bytes of its own whichever option wins.

| Option                                              | What changes                                                                              | Source-tree tests                                                                                               | Verdict            |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------ |
| (a) generated copy, checked like `theme-copies.mjs` | one file in the skill's `scripts/`, plus about 15 lines in a script and 3 in `check-repo` | work unchanged: `import './glance.mjs'` exists                                                                  | smallest           |
| (b) the build copies the file into the plugin       | a new cross-plugin copy rule in `emit/build.ts` and the catalog schema                    | break: `check.mjs` imports `./glance.mjs`, which exists only after a build (inferred from the two import lines) | no                 |
| (c) split the parser out                            | move lines 1 to 206 into a new module, import it in glance.mjs, update its test           | work, but the module still has to reach the second plugin, so it needs (a) or (b) as well                       | no, it adds a step |

(a) measured with `S/glance-copy.mjs`: it writes the copy as the source with a notice line under the shebang
(`// Generated by … Do not edit.`), then compares text with CRLF as LF, as `staleCopies` does (`theme-copies.mjs`
verified). It said STALE with no copy, fresh after writing, STALE after one line was added to the source, fresh again
after removing it. The copy imported from another folder gave `parse`, `layers`, `glance` and `run`, and parsed a
one-task plan. The CLI guard (`process.argv[1]` equals this file) does not fire when `check.mjs` imports it.
Cost of (a): 300 duplicate lines in git, which the skill scanner reads twice (the scan passes today for glance;
inferred for the copy). Same trap as the theme copies: nobody edits the copy. check-repo says "stale: run
`node scripts/…`".

If the copy bothers you, (c) with (a) copies 206 lines instead of 300 and costs one more file; I would not do it.

## 7. Things the proposal breaks or leaves open

- `compose.ts` `LIMITS`: 9 characters left in design-feature. Any further text there must replace some.
- `flows-uses.test.mjs:63-66`, `scripts/theme-copies.mjs:7` and its test, `scripts/install-skill-packages.mjs`,
  `.github/skill-scanner.yaml`, `.github/dependabot.yml:27-38` and `test.yml:56` hold the old paths (verified by grep).
- `plugins/flows/README.md:24` has a row for `/flows:diagrams`: it is no flows skill any more.
- `tools/installer/core/plugins.ts:44` derives the bundle ids from dead-skills' dependencies, so `diagrams` joins the
  bundle if dead-skills lists it (verified). Its test uses a fixture, so it stays green (verified).
- The conductor cannot run the pages scripts before the skill is loaded, and only Claude Code installs the plugin by
  itself. On Codex and Antigravity a user who missed the README step gets the missing-piece bullet (inferred).
- Not checked: Windows, macOS, a real model following the wording, a Git-sourced Claude Code marketplace (mine was a
  local folder), opencode newer than 1.19.6.
