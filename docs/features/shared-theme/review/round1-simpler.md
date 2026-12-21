# Shared theme plan: round 1, angle "Simpler"

Read: spec.md, plan.md, flow.md (Grounding, Prior art), prior-art.md, ADRs 0015, 0018, 0020, 0023, 0024, and the code the
plan touches (`view.ts`, `ui.ts`, `context.ts`, `install.ts`, `render.mjs`, `gate-page.mjs`, `convert.mjs`,
`picture.mjs`, `draw.mjs`, `login_page.rs`, `check-repo.mjs`, `scripts/test.mjs`, `treefmt.toml`, `.gitattributes`).
Ran: a WCAG contrast calculation on the plan's Step 1 values (Node 26), and prettier 3.9.10 from the Nix store on a
sample of naive generator output. `node_modules` is missing in this checkout, so I ran no repo test.

## S1 (should-fix): the installer does not need a generated copy

**What:** Task 7 and Task 1 add a `terminal` key to `theme.json`, a generated `tools/installer/ui/theme.ts` holding four
ANSI names, a stale check for it, a test assertion, and edits to five installer files. The values it holds
(`green`, `yellow`, `red`) are what the installer already writes as literals, so most of the 5-file edit changes no
output.

**Why:**

- Only a few lines change behaviour: `'magenta'` at `view.ts:49`, `view.ts:184`, `view.ts:257` and `install.ts:74`
  (all to blue), and the `COLORS` map at `view.ts:175-182` (deleted, headings become bold only).
- `ui.ts:180,186` and `context.ts:27-28` already say `'green'`, `'yellow'`, `'red'`. Swapping them for
  `TERMINAL.add/mod/del` (same strings) is churn in two extra files.
- The map would not be the one place anyway. Task 7 Step 3 lists `view.ts:193-220,275`, but `view.ts:252`
  (`['bold','green','inverse']`), `:303-308` (Install, Remove, Update, Turn on, Turn off, Danger) and `:321` also write
  `'green'`, `'red'` and `'yellow'` and are not on the list. Drift between those sites and the map is not caught by the
  check.
- Terminal names are not hex: the terminal's palette decides the pixels, so the contrast check can't cover them, and
  the "theme changed in one place" benefit is the four words in one file.
- The grounding already offered this: `grounding/sharing.md:19` row d, "a role to ANSI-name map, **or leave it out**".
  R8 (spec) is met by the escape codes; it does not ask for the names to come from `theme.json`.
- ADR 0024 line 22 says "Five generated files"; the plan makes four. Dropping the installer copy makes it three and
  the ADR (an untracked draft) is cheap to fix now.

**Check:** read `view.ts:41-60,170-225,240-325`, `ui.ts:160-190`, `context.ts:20-30`, `install.ts:42,74` and ran
`rg` for every colour literal under `tools/installer`.

**Options:**

1. Drop the `terminal` key, the `theme.ts` copy, its test assertion and its `copies()` entry. In `view.ts` add one
   exported constant (`ACCENT = 'blue'`) used by `frame`'s default, `pointer`, the start-screen title, and by
   `install.ts:74` (it already imports from `view.ts`). Delete `COLORS`. Task 7 touches `view.ts`, `install.ts`,
   `view.test.ts` only. Edit ADR 0024's "Five" to three and its first paragraph, and the plan's Files block.
2. Keep the generated copy but hold only `accent` (the one value that changes), and leave the status literals alone.
   Still a generated file for one word.
3. Move Task 7 out of this run (R8 is P1) and do the three-line change as its own commit.

## S2 (consider): order the work so the P0 core lands whole and copies appear with their consumer

**What:** Task 1 (~300 lines) writes all four copies up front, including the BPMN and installer copies that nothing
imports until Tasks 5 and 7, and Task 2 (~25 lines, depends only on Task 1) is the first thing that guards any of them.
Between the Task 1 and Task 2 commits there are four committed generated files and no check.

**Why:** Spec P0 is R1 to R5 (flows pages, Mermaid, contrast, one place, login page). R7 (BPMN) and R8 (installer) are
P1. All of Tasks 2 to 7 depend only on Task 1, so the plan has a free ordering but names none. `copies()` is meant to
grow one entry per consumer (R9), so adding each entry in its consumer's task is also what a later part will do.

**Check:** read the spec's P0/P1 split and the Depends-on line of every task.

**Options:**

1. Fold Task 2 into Task 1 so no copy is ever committed unguarded.
2. Task 1 emits only the flows copy and the login CSS; Task 5 adds the BPMN entry (and its test line in
   `theme.test.mjs`); Task 7, if kept, adds its own. Land Tasks 1 to 4 and 6 first, then 5 (and 7).
3. Leave it; the cost is a larger first commit and a short window with no guard.

## S3 (consider): `accentText` is redundant with `accent` by the plan's own numbers, and `error` equals `del`

**What:** The plan has `accent` and `accentText` (`#2456c7` / `#2150b8` light, `#7aa5f7` / `#8cb1f7` dark), plus `error`
and `del` with identical values (Step 1 table row "error, del").

**Why:** I computed WCAG ratios on the Step 1 values. `accent` alone already passes the 4.5:1 text floor everywhere
`accentText` is declared to be used: light 6.17 on bg, 5.71 on surface, 5.34 on accentSoft; dark 7.01, 6.32, 5.91.
`onAccent` on `accent` is 6.50 light and 7.01 dark. The mock kept a separate `text` for Cobalt only because
`mock/accents.mjs` shares one schema with Tangerine and Marigold, whose fills do not pass as text. The visible
difference between the two blues is small (6.17 vs 6.87 on bg). Removing the role drops two values, three contrast
pairs, and Task 3's split of "`--link` to `--accent-text` for link text but `--accent` for focus rings, tab and tree
bar" into one name.

**Check:** ran a Node script computing the ratios for every accent pair in plan Step 1; read `mock/accents.mjs`.

**Options:**

1. Delete `accentText`; links, focus, tab and the key box use `accent`. Keep `accentSoft` and `onAccent`.
2. Keep both if the user wants links one step darker than the button; say so in D3, since D2 says the user picked the
   look from the mock (so this is the user's to confirm).
3. Merge `error` into `del` (same value, same pair checks). Optional: they differ in meaning, not in colour.

## S4 (consider): the generated JS and TS copies must be prettier-stable by hand; the repo already excludes generated files from treefmt

**What:** Global Constraints and Task 1 Step 6 require the generator to emit `.mjs` and `.ts` that survive
`prettier --single-quote --print-width 120` byte for byte, otherwise the commit hook reformats a copy and the repo check
then calls it stale.

**Why:** Prettier reflows naive emitter output. I ran prettier 3.9.10 over a one-line `THEME` object and a long
single-quoted `ROOT_CSS` string: it expanded the object across lines and moved the string to the line after `=`. So the
emitter needs matching rules (always-expanded objects, template literal for the CSS), and every prettier bump can break
it. `treefmt.toml` already excludes a generated file, `.pre-commit-config.yaml`, with the comment "reformatting them
would churn every sync". `.css` is not formatted at all, so only the three JS and TS copies are affected.

**Check:** ran prettier from `/nix/store/*-prettier-3.9.10` on a sample; read `treefmt.toml` `excludes` and `includes`.

**Options:**

1. Add the three copies to `treefmt.toml` `excludes`; drop the "byte-stable under the formatters" constraint and Step 6.
   Cost: the AGENTS.md note to rerun `nix develop` after an excludes change, and one more exclude per future part (R9).
2. Keep the constraint; emit one key per line and a template literal, and let Step 6 catch regressions. Pin the
   format in `theme.test.mjs` by running the repo's prettier over the output when it is on PATH.

## S5 (consider): the contrast pair list lives in `theme.json` but only the script reads it

**What:** `theme.json` carries a `contrast` list of `[foreground, background, minimum]` role pairs (D4, Step 1), and
`readTheme` validates the roles it mentions.

**Why:** It is a configuration surface read by exactly one script. It also lets a text role be added without a pair, which
the check then never tests, against R3's "every text colour" and G3's "no part can quietly drift". Roles already fall
into three classes (text, graphic lines, exempt hairline), so the script can derive the pairs from the classes.

**Check:** read Step 1's pair prose, D4, and Review Focus 2 (the role validation `readTheme` already needs).

**Options:**

1. Hard-code two role lists in `scripts/theme.mjs` (`TEXT` at 4.5, `GRAPHIC` at 3) and check each on `bg` and
   `surface`; drop the `contrast` key. A new role must be placed in a list or `readTheme` refuses it.
2. Keep the list but make `readTheme` fail when a role is in no pair and is not `line`.
