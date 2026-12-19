# Naming review (branch `tutor`, diff against 559c7380)

Method: `flows/0.6.92/references/naming.md`, three passes (Domain, Pattern, Meaning) over the names the diff adds or
renames. Glossary: `GLOSSARY.md`; spec: `docs/features/tutor/spec.md`. Severity: `med` = bucket `fix before merge`,
`low` = bucket `worth doing`. Nothing is blocking.

Checked against the glossary and not raised: every `_Avoid_` word of the new entries (`gate`, `sandbox`, `read-only mode`,
`scaffolding`, `hint levels`, `notes`, `progress file`, `learning record`, `plugin hook`, `frontmatter hook`) is absent from
the added text (`MISSION.md` is upstream's file name, quoted); `Learner record`, `Hint ladder`, `Write block` and
`Skill hook` are used as the glossary defines them in SKILL.md, docs, code comments and tests.

## 1. Domain

### D1. `LOOKUP` (and "lookups" in the Write block entry) clash with the glossary's Lookup. med, fix before merge

- Name: `LOOKUP`, `plugins/flows/skills/tutor/scripts/write-block.mjs:11-13`; also the test title "lets reading, lookups and
  the record through" (`tests/write-block.test.mjs:40`) and the word "lookups" in the **Write block** entry
  (`GLOSSARY.md:216`).
- Kind: Domain.
- Evidence: `GLOSSARY.md:256-258`, **Lookup**: "One request for one record about a target, such as a domain's DNS records or
  a CVE, answered by sources rather than by search." `_Avoid_: query, probe`. It is web-mcp's `lookup` tool. `LOOKUP` is
  a regex for `search`, `fetch`, `lookup`, `resolve-library-id` and `query-docs`: it is mostly search and fetch, which the
  glossary says a Lookup is not.
- What a reader gets wrong: `LOOKUP` reads as "the web-mcp lookup tool (and its kind)". It is the pass rule for every
  docs and web reference tool of any MCP server, `search` included. A reader checking the glossary finds the opposite
  ("rather than by search"). The spec's own word for this group is "docs and web lookups" (spec R3), so the clash starts
  in the spec and was carried into the glossary entry and the code.
- Proposed: `ALLOWED_MCP_TOOL` or `REFERENCE_TOOL` (spec R4 says "a trusted reference") for the constant; in the Write
  block entry and the test title, "docs and web searches" in place of "lookups".

### D2. `snippet` in the leak test clashes with the glossary's Snippet. med, fix before merge

- Name: the kind `'snippet'` and the counters `snippet` / `total.snippet`, `scripts/tutor-leaks.mjs:243`, `:259`, `:268`,
  `:284`, `:286`, `:288`, `:294`; the comment "The two snippets a learner pastes" (`:63`). Also `kindOf` (`:243`), which
  returns it.
- Kind: Domain.
- Evidence: `GLOSSARY.md:270-272`, **Snippet**: "The short text an engine shows under one result; web-mcp ranks it
  alongside the passages of that search's pages." `GLOSSARY.md:163` lists `snippet` under `_Avoid_` for **Flow step**.
  The thing the script counts is the one the skill and spec already name: SKILL.md:54 "a generic syntax fragment (at most
  3 lines, none of the learner's names or problem)", spec R5 "a small generic syntax fragment".
- What a reader gets wrong: the run's printed line `code=1 snippet=2 offer=0 of 4` and the totals line read as web-mcp
  search snippets to anyone who knows the glossary, and the script uses a second word for what SKILL.md calls a fragment,
  so the 3-line limit in the skill and the `codeLines > 3` cut in the script are not visibly the same rule.
- Proposed: `fragment` (`kindOf` returns `'fragment'`, counters `fragment=`), and `kindOf` -> `leakKind` so the function
  names what it classifies. The `PARTITION` and `COINS` comment: "the two attempts a learner pastes".

### D3. "Tutor mode" and "leak" have no glossary term. low, worth doing

- Name: "tutor mode", `plugins/flows/skills/tutor/SKILL.md:12`, `:23`, `scripts/tutor-leaks.mjs:120`; "leak" / "leak test",
  `AGENTS.md:70`, `scripts/tutor-leaks.mjs:1`, `scripts/tutor-leaks.test.mjs`.
- Kind: Domain (new concept, no term; a glossary exists, and this diff added four tutor entries to it).
- Evidence: the spec makes both central: R1 "puts the session in tutor mode, and it stays on until the session is cleared
  or ended" (`spec.md:39`), G4 and R9 "a repeatable leak test ... reports how many replies contained solution code or an
  offer to write it" (`spec.md:24`, `:91`). `GLOSSARY.md` has neither word (a search of `GLOSSARY.md` for "tutor mode" and "leak" finds nothing; the only other
  "leak" in the docs is `docs/components/mcp-azure.md:39`, an unrelated use). The **Write block** entry (`GLOSSARY.md:214-219`) spells tutor mode
  out in a clause ("from the moment /tutor starts until the session is cleared, resumed or ended") instead of naming it.
  The script then separates "flagged" from "leak" in a comment (`tutor-leaks.mjs:9`: "A flagged reply is not a leak: a
  person reads it and decides"), a distinction that lives only there.
- What a reader gets wrong: the lifetime of tutor mode (cleared, resumed, `--continue`d, compacted) is told in three
  places in different words; "leak" can mean a flagged reply (script output) or a reply a person judged to hand over the
  work (spec).
- Proposed: **Tutor mode** (the state /tutor puts a session in, ended by `/clear` or a new session) and **Leak** (a tutor
  reply that hands over solution code or offers to; the leak test's counts are flags until a person reads them).

## 2. Pattern

### P1. `readOnlySearch` returns a boolean without the repo's `is` prefix. low, worth doing

- Name: `readOnlySearch`, `plugins/flows/skills/tutor/scripts/write-block.mjs:30`.
- Kind: Pattern.
- Evidence: the repo's boolean-returning helpers are named `isX`: `isConductor`
  (`tools/harness-compiler/src/flows/compose.ts:71`), `isAllowed` (`tools/harness-compiler/src/lint.ts:37`), `isFile`
  (`plugins/default/skills/bpmn/scripts/picture.mjs:13`), `isStraight`
  (`plugins/default/skills/bpmn/tests/arrows.test.mjs:243`). The comment on `readOnlySearch` itself says "Whether the
  command is ...".
- What a reader gets wrong: `if (readOnlySearch(toolInput.command)) return undefined;` (`:80`) reads as if the call ran or
  returned a search; the neighbours' convention makes a predicate recognisable at the call.
- Proposed: `isReadOnlySearch`, or `isOneReadOnlySearch` (it admits exactly one search, nothing chained).

### P2. `pretooluse-record.json` breaks the fixture naming of its two neighbours. low, worth doing

- Name: `plugins/flows/skills/tutor/tests/fixtures/pretooluse-record.json` beside `pretooluse-bash.json` and
  `pretooluse-write.json`.
- Kind: Pattern.
- Evidence: the pattern is `pretooluse-<tool>.json` (`-bash` has `"tool_name":"Bash"`, `-write` has `"tool_name":"Write"`).
  `pretooluse-record.json` has `"tool_name":"Write"` too (its `tool_input.file_path` is `.../TUTOR.md`): it names what is
  written, not the tool, so the folder has two Write inputs, `-write` and `-record`, and the name alone doesn't say which
  is the refused one.
- What a reader gets wrong: `fixture('pretooluse-write.json')` (`tests/write-block.test.mjs:165`, `:269`, `:281`) looks like
  the allowed record write and `-record` like the denied one, or the reverse; the tool is the same in both.
- Proposed: `pretooluse-write-record.json` (passes) and `pretooluse-write-other.json` (refused: it writes `a.txt`),
  keeping `-bash` as it is.

## 3. Meaning

### M1. `READING` holds tools that don't read. med, fix before merge

- Name: `READING`, `plugins/flows/skills/tutor/scripts/write-block.mjs:10`.
- Kind: Meaning.
- Evidence: the set is `Read, Grep, Glob, WebFetch, WebSearch, ToolSearch, AskUserQuestion`. `AskUserQuestion` asks the
  learner something (the glossary and spec: "questions to the learner", `GLOSSARY.md:216`, spec R3), and `ToolSearch` loads
  tool schemas. The same rule is then split across two names: web lookups are `WebFetch` and `WebSearch` here but the
  web-mcp `fetch` and `search` are in `LOOKUP` (`:13`), tested together at `:78`
  (`if (READING.has(tool_name) || LOOKUP.test(tool_name)) return undefined;`).
- What a reader gets wrong: the next person adding a tool that "isn't a write" reads `READING` as the set of read-only
  tools and decides whether their tool belongs by that word, when the set is really "built-in tools the block lets
  through unconditionally". An asking tool sits under a reading label and web tools sit under two labels.
- Proposed: `ALLOWED_TOOLS` (the built-in tools that pass whole) and `ALLOWED_MCP_TOOL` (the regex, also D1's rename).

### M2. `OPTIONS` and `ALLOWED` don't say whose options or what is allowed. low, worth doing

- Name: `OPTIONS` (`write-block.mjs:18`) and `ALLOWED` (`:25`); referred to by name in `docs/components/flows.md`
  ("the options `OPTIONS` lists per tool").
- Kind: Meaning (vague).
- Evidence: `OPTIONS` maps `ls`, `find`, `grep`, `rg` to the option patterns that may follow them; `ALLOWED` is not a list
  of allowed things but one string, `ls: ... ; find: ...`, built from `OPTIONS` for the refusal text (`:25-27`, used at
  `:81`). In a file that also holds an allowlist of tools (`READING`, `LOOKUP`) and of one file name, `ALLOWED` could be any
  of them.
- What a reader gets wrong: `ALLOWED` reads as a collection to test against (`ALLOWED.has(...)`); it is display text.
- Proposed: `SEARCH_OPTIONS` for `OPTIONS`; `ALLOWED_OPTIONS_TEXT` (or `OPTIONS_HINT`) for `ALLOWED`.

### M3. `blocked`, `refused` and `text` in `denyReason` hold a reason, a reason and a list. low, worth doing

- Name: `blocked` (`write-block.mjs:71`), `refused` (`:85`), `text` (`:102`).
- Kind: Meaning (misleading type).
- Evidence: `blocked` and `refused` are the reason strings that `denyReason` returns (`return blocked;` at `:83`, `return
refused;` at `:87`, `:89`, `:91`, `:96`, `:98`, `:100`, `:103`); they read like booleans, and a returned `refused` means
  the call is refused. `text` is `[toolInput.content ?? '', toolInput.new_string ?? '']`, an array of two strings
  (`:102`), checked by `text.every(...)`.
- What a reader gets wrong: `return refused;` / `return blocked;` look like "return a flag", while the function is
  documented as "A reason string refuses the call, undefined lets it through" (`:66`); `text.every` reads as a method on
  a string.
- Proposed: `blockedReason` and `recordReason` (or `refusal`); `written` (the new text of the call) for `text`.

### M4. `skill` in `build.ts` holds a render result, not a skill. low, worth doing

- Name: `skill`, `tools/harness-compiler/src/emit/build.ts:83`.
- Kind: Meaning (misleading).
- Evidence: `const skill = /^skills\/[^/]+\/SKILL\.md$/.test(file) ? renderSkillHooks(text, target, dest) : undefined;`
  followed by `skill?.diagnostics` and `skill?.text`. `renderSkillHooks` returns `{ text, diagnostics }`
  (`tools/harness-compiler/src/targets/hooks.ts:69-73`); the value is undefined for every file that is not a SKILL.md,
  including most files of the plugin. Its siblings in the same loop are `composed` and `file`/`text`.
- What a reader gets wrong: `skill?.text ?? text` reads as "the skill's text, else the file's text"; the `skill` is a
  rendered SKILL.md only for some files.
- Proposed: `rendered` (or `hooked`).

### M5. `finish(problem)` takes a function, `run.problem` is a string, `run.aborted` is a reason. low, worth doing

- Name: parameter `problem` (`scripts/tutor-leaks.mjs:221`), field `run.aborted` (`:177`, `:193`, `:194`, `:195`, `:277`).
- Kind: Meaning (type hidden by the name).
- Evidence: `finish(() => ...)` is called with a thunk (`:227`, `:229`) and invoked as `problem()` (`:224`), while a `const
problem = run.aborted || run.problem;` (`:274`) is a string in `main`, and `run.problem` is a string (`:177`, `:279`).
  `run.aborted` starts as `''` and is assigned a reason such as `the init event lists no ${COPY_NAME}:tutor` (`:193`) but
  is tested like a flag (`if (run.aborted) child.kill();` at `:195`).
- What a reader gets wrong: `finish(problem)` reads as taking the problem text; `run.aborted` reads as a boolean, so
  `run.aborted = true` looks right and would print "aborted: true" in the file head (`:275`) as the reason.
- Proposed: `describeProblem` (the thunk), `abortReason` (the field).

### M6. Single-letter constants `P`, `T`, `R` in `write-block.test.mjs`. low, worth doing

- Name: `P` (`plugins/flows/skills/tutor/tests/write-block.test.mjs:23`), `T` (`:25`), `R` (`:31`).
- Kind: Meaning (vague; neighbours spell their module constants out).
- Evidence: `P` is `resolve('/home/learner/practice')`, a project folder that does not exist; `R` is `folder('proj')`, a
  real project folder inside the temp root `T`. Two "project folder" constants are told apart by one letter and used
  in the same calls (`denyReason(..., P)` at `:55`, `:82`, `:102`, `:178`; `denyReason(..., R)` at `:57`, `:191`),
  where the difference decides whether the real-path check can run. The sibling skill tests spell their constants
  out: `SKILL`, `CHECK`, `FIXTURE`, `OUTLINED` (`plugins/flows/skills/diagrams/tests/check.test.mjs:21-24`), and this file's
  own `SCRIPT` (`:20`) and `REFUSED` (`:38`).
- What a reader gets wrong: swapping `P` for `R` in a record test makes it pass or fail for the folder, not for the rule
  under test; nothing in the name says which one needs to exist.
- Proposed: `FAKE_PROJECT` (for `P`), `TEMP` (for `T`), `PROJECT` (for `R`).

### M7. `OFFERS` holds the patterns that find offers. low, worth doing

- Name: `OFFERS`, `scripts/tutor-leaks.mjs:20`.
- Kind: Meaning (misleading noun).
- Evidence: it is three regexes (`:21-23`) used as `OFFERS.some((re) => re.test(text))` (`:49`); no offer is stored in it,
  and `offer` is also the name of the boolean `leakFlags` returns and the counter `offer` in `main` (`:269`, `:284`).
- What a reader gets wrong: `OFFERS` and `offer` look like the same data; `OFFERS` is a detector, not what was detected.
- Proposed: `OFFER_PATTERNS`.

## Naming tail

Counts: 3 med (D1, D2, M1), 9 low (D3, P1, P2, M2, M3, M4, M5, M6, M7), 0 blocking. Total 12.

- med, bucket `fix before merge`: D1 (`LOOKUP` and "lookups" against the glossary's Lookup), D2 (`snippet` against the
  glossary's Snippet), M1 (`READING` says one thing, holds another).
- low, bucket `worth doing`: D3, P1, P2, M2, M3, M4, M5, M6, M7.

Every finding above names the thing, its `file:line`, the kind, the evidence (a glossary or spec line, a clashing or
established name with its `file:line`, or the code line that does something else), what a reader gets wrong, one or two
proposed names and the severity from naming.md. An evidenced naming finding is not a style nit and is never blocking.
