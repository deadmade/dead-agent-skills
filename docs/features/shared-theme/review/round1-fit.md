# Plan review, round 1: fit

Angle: contradictions with existing code, responsibility, blast radius, task order, cited lines. Checked against `main`
at c36c7282 (equal to `origin/main`). Node 26.14.0 from the Nix store; no build and no `npm test` was run.

| id  | severity   | what                                                                                      |
| --- | ---------- | ----------------------------------------------------------------------------------------- |
| F1  | should-fix | Task 5 leaves a pinned old red in `draw.test.mjs:131`; the test fails after the change    |
| F2  | should-fix | Task 7's `NO_COLOR` test cannot work in `view.test.ts`: it either fails or proves nothing |
| F3  | should-fix | No task commits ADR 0024 and the GLOSSARY entry; the ADR says five copies, the plan four  |
| F4  | should-fix | The rename tests miss a leftover `var(--old)`; `gate-page.mjs:811` holds names in JS      |
| F5  | should-fix | Task 7 routes only part of the installer's colour literals through `TERMINAL`             |
| F6  | consider   | Formatter stability of the copies is a one-time hand check; this bug class happened here  |
| F7  | consider   | Two Task 1 test expectations count the problems wrong                                     |
| F8  | consider   | `node --test tools/installer/` also runs stale compiled tests                             |
| F9  | consider   | The role-to-bpmn-js mapping sits in the generator, the role-to-Mermaid one in the part    |
| F10 | consider   | The gate page's amber "asked in chat" dot turns Cobalt without the plan saying so         |

## F1 (should-fix): `draw.test.mjs:131` pins the old red, and Task 5 does not touch that file

- **Wrong:** Task 5 changes `convert.test.mjs` only and expects in Step 4 "PASS; `draw.test.mjs` still sees uppercase
  hex". But `plugins/default/skills/bpmn/tests/draw.test.mjs:131` is
  `assert.equal(fill('fix'), '#FFCDD2');` (test `every step has the colour of its department or its own`). With the
  theme, a step named `red` gets `#F6E2DF`, so this test fails. `draw.test.mjs` is in neither Task 5's Files nor the
  Design's Files block.
- **Why:** `draw.mjs:192` writes `bioc:fill` from `convert()`'s `colours`, which Task 5 Step 3 fills from
  `DEPARTMENTS`. The test is not skipped here or in CI: `draw.test.mjs:17-20` skips only when the packages can't be
  downloaded, and throws under `CI`. The commit hook runs the node suite (`flake.nix:58`), so Task 5's commit fails.
- **Check:** read `draw.test.mjs:17-20,113-132`, `draw.mjs:180-194`, `convert.mjs:24-31,218-221`; the package cache
  exists on this machine (`~/.cache/dead-agent-skills/bpmn-node/<hash>`). Not run with the change applied (walked, not
  executed). The grounding names `draw.test.mjs:113` as a colour pin; the plan carried over only the regex at `:119-120`.
- **Options:** (1) add `draw.test.mjs` to Task 5 and the Files block, with `:131` reading `DEPARTMENTS.red.fill` from
  `../scripts/theme.mjs`; (2) assert there only that `fill('fix')` differs from the department's fill, and leave the
  value to `convert.test.mjs`.

## F2 (should-fix): the `NO_COLOR` test in `view.test.ts` fails or passes without testing anything

- **Wrong:** Task 7 Step 1 adds to `view.test.ts`: "with `NO_COLOR=1` the rendered lines contain no `\x1b[`".
  `tools/installer/ui/view.test.ts:2` sets `process.env.FORCE_COLOR = '1'` for the whole file, and Node lets
  `FORCE_COLOR` win over `NO_COLOR`. If the test deletes `FORCE_COLOR` first, the output is a pipe under `node --test`,
  so there is no colour with or without `NO_COLOR`, before and after the change: it is not a failing test in Step 2 and
  does not guard Review Focus 5.
- **Check (ran):** a script calling `styleText('blue', 'x')` with stdout piped, Node 26.14.0:

  ```
  FORCE_COLOR=1                 "\u001b[34mx\u001b[39m"
  FORCE_COLOR=1 + NO_COLOR=1    "\u001b[34mx\u001b[39m"
  NO_COLOR=1 only (pipe)        "x"
  neither (pipe)                "x"
  Warning: The 'NO_COLOR' env is ignored due to the 'FORCE_COLOR' env being set.
  ```

- **Options:** (1) drop the test and keep `view.ts:41` as "must not change", checked by a test that every colour in
  `view.ts`, `ui.ts`, `context.ts` and `install.ts` goes through `paint` (no `\x1b[3` literal in the sources);
  (2) test it in a child process with `FORCE_COLOR` unset and a pipe, and say in the plan that it is a regression
  guard that passes before the change; (3) pass `{ stream }` with a fake TTY stream to `styleText` in one direct test,
  which is the only way `NO_COLOR` itself is exercised.

## F3 (should-fix): the ADR and the glossary term are never committed, and the ADR disagrees with the plan

- **Wrong:** D10 records ADR 0024 and the glossary term **Theme**, and Task 2 Step 4 writes "(ADR 0024)" into
  AGENTS.md. Both exist only in the main checkout, uncommitted: `git status` shows ` M GLOSSARY.md` and
  `?? docs/adr/0024-one-theme-file-with-a-generated-copy-per-part.md`. No task's Files or `git add` names them. The
  worktree step moves only `docs/features/<slug>/` (`plugins/flows/steps/worktree.toml:17-22`), so a build in a
  worktree ships an AGENTS.md line that points at an ADR the branch does not have.
- **Also:** the ADR's Consequences say "Five generated files are committed"; the plan generates four
  (`plan.md` Task 1 Files, test `copies cover every part`: "the four copy paths").
- **Check:** `git status --short docs/adr GLOSSARY.md`; read `worktree.toml:10-25`, ADR 0024, plan Tasks 1 and 2.
- **Options:** (1) add `GLOSSARY.md` and the ADR to Task 2's Files and commit, with the note that they are carried
  from the main checkout into the worktree, and correct the ADR to four copies; (2) a Task 0 that commits both.

## F4 (should-fix): a missed rename leaves `var(--old)` undefined, and the planned tests don't see it

- **Wrong:** Tasks 3, 4 and 6 rename each part's variables (`--panel`, `--link`; `--node`, `--strong`, `--body`,
  `--dim`, `--faint`, `--ok`, `--risk`; `--color-*`, `--font-*`). The new tests check only that the page contains
  `ROOT_CSS` and lacks a few old strings (`#fbfaf7`; `#f6f6f4`, `#9a5800`, `--faint`, `--dim`; `oklch(`). A leftover
  `var(--strong)`, `var(--ok)`, `var(--risk)`, `var(--node)`, `var(--body)`, `var(--panel)`, `var(--link)` or
  `var(--color-rule)` passes every planned test and draws wrong (an undefined variable makes the declaration invalid
  at computed-value time; standard CSS, not run in a browser here).
- **Where the plan's list is short:** Task 4 names the CSS head `gate-page.mjs:521-541`, but the token names also sit
  in JS: `gate-page.mjs:811` is
  `mk('ah', '--line'), mk('ahf', '--faint'), mk('ahs', '--strong'), mk('ahn', '--ok')` (the arrowheads), and
  `--strong` alone is used at `:595, 602, 612, 629, 630, 636`. The graph-line rename `--line` → `--edge` must include
  `mk('ah', '--line')` or arrowheads keep the hairline colour while their lines change.
- **Check:** `rg` over `gate-page.mjs`, `render.mjs:295-358`, `login_page.rs:515-551`; read the three planned tests.
- **Options:** (1) one test per page: every `var(--x)` (and every `'--x'` handed to `mk`) in the output is declared in
  `ROOT_CSS` or in the part's own layout `:root`; for Rust, the same over `THEME_CSS` + `STYLE`; (2) at least extend
  each "none of" list to every old name the task renames, and name `gate-page.mjs:811` in Task 4 Step 3.

## F5 (should-fix): Task 7 leaves half of the installer's status colours as literals

- **Wrong:** Step 3 routes `view.ts:193-220,275`, `ui.ts:180,186` and `context.ts:27-28` through `TERMINAL`. Still
  literal after it: `view.ts:252` (`['bold', 'green', 'inverse']`, the Apply button), `:303-308` (the review screen's
  Install/Remove/Update/Turn on/Turn off/Danger colours) and `:321` (`['bold', 'green']`). So `terminal.add` in the
  theme file changes "will install" but not "Install" on the review screen, and the stale-copy check can't see it:
  the generated map is held to the theme, its users are not.
- **Also unsaid:** `view.ts:249` paints the start screen's `●` and the page title with `COLORS[p.id]`. Step 3 deletes
  `COLORS` and makes headings bold; it does not say what the `●` becomes (R8 covers frame, pointer, status and headings).
- **Check:** `rg` for every `paint(`/colour name in `view.ts`, `ui.ts`, `context.ts`, `install.ts`; read
  `view.ts:170-330`. All line numbers the task cites match.
- **Options:** (1) list `view.ts:249, 252, 303-308, 321` in Step 3 and say `●` is uncoloured or `TERMINAL.accent`;
  add a test that the sources name no colour literal outside `theme.ts`; (2) drop `terminal` from the theme file and
  the generated `theme.ts`: four fixed ANSI names with no hex behind them; Task 7 then only changes magenta to blue
  and removes `COLORS`, and R8 is held by `view.test.ts` (this also removes Task 7's dependency on Task 1).

## F6 (consider): the copies' formatter stability is checked once by hand

- **Wrong:** Global Constraints want the copies "byte-stable under the repo's formatters"; Task 1 Step 6 checks that
  once with `npx prettier`. Nothing checks it later: `test.yml` runs no formatter, and prettier is not a dependency.
  The copies' shapes are written inline (`{ blue: { fill, stroke }, … }`,
  `{ accent: 'blue', add: 'green', mod: 'yellow', del: 'red' } as const;`), which prettier keeps only while the line is
  at most 120 wide. A later theme edit that crosses it gives a loop on a Nix machine: the hook's treefmt reflows the
  copy, check-repo calls it stale, the script writes the unformatted form back.
- **Why:** the same bug was fixed for the precedent this plan follows:
  `docs/solutions/flows-uses-rewrites-catalog-json-with-every-array-split.md`, `scripts/flows-uses.mjs:199`.
- **Check:** read `treefmt.toml` (prettier on `*.mjs`, `*.ts`, `*.json`; `.css` unmatched, as the plan says),
  `flake.nix:58-86`, `test.yml`. Prettier itself was not run.
- **Options:** (1) the generator writes every object one property per line (prettier keeps an object expanded at any
  width) and long values as template literals; say so in Step 4; (2) list the three JS/TS copies in `treefmt.toml`'s
  `excludes`, with a comment, noting AGENTS.md calls that list "every vendored path" and `scripts/test.mjs:15-21`
  reads it as such.

## F7 (consider): two Task 1 tests expect the wrong number of problems

- **Wrong:** `a pair below its minimum is named`: with `light.muted = '#9a958d'` the plan expects "one problem … (and
  its surface twin)". The declared pairs also hold `muted`/`accentSoft` at 4.5, so there are three.
  `departments need … outlines`: `red.stroke = '#e0b0a8'` fails both stroke on fill and stroke on `light.bg`, two
  problems.
- **Check (ran):** WCAG ratios in Node: `#9a958d` on bg 2.83, surface 2.61, accentSoft 2.44; `#e0b0a8` on
  `#f6e2df` 1.54, on bg 1.82. The same script confirms every pair the plan declares passes in both modes (tightest:
  light `edge` on `surface` 3.05) and every department passes (stroke on fill 4.16 to 5.33).
- **Options:** assert "includes a problem matching …" instead of a count, or state three and two.

## F8 (consider): `node --test tools/installer/` runs stale compiled tests

- **Wrong:** Task 7 Step 4 runs `node --test tools/installer/`. In a checkout where `npm pack`/`prepack` has run, the
  folder holds gitignored `*.test.js` beside old `*.js` (`scripts/test.mjs:8-9` names this trap). They test the old
  code and pass whatever Task 7 does.
- **Check (ran):** `node --test tools/installer/ui/` here: 62 tests; the two `.ts` files alone: 17 + 11; the two stale
  `.js` files (dated 1 Nov): 34.
- **Options:** `node scripts/test.mjs node`, or name the `.ts` files.

## F9 (consider): BPMN's role mapping is in the generator, Mermaid's in the part

- **Wrong:** D3 and the Seams say each part maps its own names onto the theme's roles. `render.mjs` does
  (`mermaidConfig`), but for BPMN the generator writes
  `PICTURE = { background: light.bg, fill: light.bg, stroke: light.muted, label: light.text }`, so `scripts/theme.mjs`
  knows bpmn-js's three settings, and choosing another role for BPMN lines means editing the generator, not
  `picture.mjs`. Separately, three files are named `theme.mjs`, one hand-written (`scripts/`) and two generated; the
  AGENTS.md trap line in Task 2 Step 4 ("never edit a theme copy (`theme.mjs`, …)") reads as covering the script.
- **Check:** read plan Task 1 Step 4 and Task 5, `picture.mjs:125-145`, `render.mjs:365-379`.
- **Options:** (1) the BPMN copy exports `DEPARTMENTS` and the light roles (uppercase); `picture.mjs` picks
  `bg`/`muted`/`text`; (2) keep it and say in D3 that BPMN is the exception; in AGENTS.md name the copies by full path.

## F10 (consider): the gate page's amber dot changes meaning silently

- **Wrong:** Task 4 lists "`--accent` → `--accent`" as a no-op. Today `--accent` is amber and has one use,
  `gate-page.mjs:570` (`.inchat::before`, the dot before "N decisions are asked in chat"); the comment at `:520` says
  "amber asked in chat, green new, red gone". After the task the dot is Cobalt and the comment is false. R6 lists what
  Cobalt may mark; this dot is not obviously on it ("count chips" may be meant).
- **Check:** `rg accent gate-page.mjs` (three hits: `:525`, `:538`, `:570`), read `:520, 766-768`.
- **Options:** say in Task 4 that the dot becomes `--accent` (and fix the comment at `:520`), or give it `--mod`.

## Cleared

- Every `file:line` the plan cites says what the plan claims: `render.mjs:15-47, 283-284, 365, 386`;
  `gate-page.mjs:521-541, 527-528`; `gate-page.test.mjs:441`; `convert.mjs:24-30, 97`; `convert.test.mjs:310`;
  `draw.mjs:192`; `draw.test.mjs:22`; `picture.mjs:133`; `login_page.rs:478, 515-551`; `check-repo.mjs:103-111`;
  `view.ts:41, 49, 175-182, 184, 193-220, 248, 257, 275, 290`; `ui.ts:180, 186`; `context.ts:27-28`; `install.ts:74`;
  `view.test.ts:118`.
- The gate page's module-graph test (`gate-page.test.mjs:428-455`) accepts `./theme.mjs`: no import of its own, name
  not on the forbidden list.
- The build ships the new plugin files: it copies whole folders and skips only `tests` and build folders
  (`tools/harness-compiler/src/emit/fs.ts:9`). `harness-compiler lint`'s patterns (`lint.ts:18-27`) match nothing in
  the generated header. BPMN and diagrams scripts run from the plugin folder, so `./theme.mjs` resolves.
- The installer package takes `tools/installer/ui/theme.js` through `package.json` `files` (`tools/installer/**/*.js`);
  `as const` passes `erasableSyntaxOnly`; root `tsconfig.json` includes the file.
- CI: `tools/http-runner/src/theme.css` is under `tools/http-runner/**`, so `crates.yml` and `crates-build.yml` start
  on a theme change; the release builds from the tag with the committed CSS. The login CSP is `'unsafe-inline'`, no
  hash of `STYLE` (`login_page.rs:25`), so a second inline block is allowed. The hook's file filter (`flake.nix:85`)
  matches `tools/theme/theme.json`. `scripts/theme.test.mjs` is picked up by `scripts/test.mjs`'s glob. `tools/theme/`
  is in no npm or Cargo workspace list.
- Windows: `.gitattributes` pins no copy to LF; the plan's CRLF handling in `staleCopies` matches what
  `check-repo.mjs:109` does for the README.
- No doc outside AGENTS.md describes the colours that change (`README.md`, plugin READMEs, `docs/components/`,
  both SKILL.md files, `references/gate-page.md` searched). The process-file colour names in `bpmn/SKILL.md:54` stay.
- No open branch other than old merged ones touches the same lines; PR 262 (diagrams dependency bump) is open and
  changes Mermaid's version, which Task 3's variables are written against.
