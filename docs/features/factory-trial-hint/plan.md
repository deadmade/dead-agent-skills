# Factory trial hint: plan

<!-- glance -->

```
Plan: Factory trial hint: plan · 2 tasks · ~5 lines · 2 files
 1  [1 Write the hint]
 2  [2 Change when to read the… ←1]

#  does                                                          files  adds                          size
1  Adds the document with its title and the one sentence that …  1      `docs/factory-trial-hint.md`  ~3
2  Changes the hint so that it says to read the stop table bef…  1      nothing new                   ~2
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                          | what                                                                                            | req |
| --------------- | ------------------------------ | ----------------------------------------------------------------------------------------------- | --- |
| module touched  | `docs/factory-trial-hint.md:3` | the hint's sentence: "before `/factory` starts any workers" becomes "before you run `/factory`" | R1  |
| must not change | `README.md:1`                  | no other document links to the hint or changes with it                                          |     |

### Flow

```flow
you     @1,1  You                    {stage 1}
hint    @2,1  factory-trial-hint.md | one sentence   {key, stage 1}
run     @3,1  /factory | first run   {stage 2}
you -> hint: read       {hot, stage 1}
hint -> run: prepares for   {hot, stage 2}
stage 1: You read one sentence.
stage 2: You start your first /factory run.
```

### Files

```files
~ docs/factory-trial-hint.md  the sentence says "before you run `/factory`"
```

### Seams

None: one document, no cross-cutting concern.

### Decisions

- **D1** What is the sentence about? → the stop table, read before the first run
- **D2** Which version of the hint? → A, the action and its reason
- **D3** What else is in the file? → a title line, "Factory trial hint", and nothing more
- **D4** Does the sentence name the stop table's path, `docs/stop-table.md`? → yes, in brackets after "stop table"
- **D5** How does the commit step work on a machine without a git identity? → it passes the name and email of 27bd9a82, the last commit on `main`, for that one commit
- **D6** Does the task run `npm test`? → no, it can't fail because of this file; the text check, the formatter and the commit hook stay
- **D7** Do the wording and the other steps change after the review? → no, they stay; the wording was changed later, by D8
- **D8** When does the sentence tell you to read the table? → "before you run `/factory`", in place of "before `/factory` starts any workers"
- **D9** What about a project that has no stop table yet? → the sentence stays; /factory then shows its starting copy itself

## Global Constraints

- The only file outside `docs/features/factory-trial-hint/` that changes is `docs/factory-trial-hint.md`.
- The title and the sentence are exactly the spec's R1, character for character.
- Nothing links to the file.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Commit messages are one sentence, with no co-author lines; stage only the task's own paths.
- No stack skill applies: the change is one Markdown file.

## Test seams

- The file's text, compared with the expected text in Task 2: catches a wrong word, a missing path, extra text and a
  formatter change. It misses whether the sentence helps a newcomer.

No test file is added: a permanent test for a throwaway document would outlive it.

## Review Focus

None. The document takes no input, and its text is compared whole.

## Tasks

### Task 1: Write the hint

Built as a8f021f9, with the wording approved then. Task 2 changes that wording; don't run this task again.

**Does:** Adds the document with its title and the one sentence that tells a first-time user to read the stop table.
**Delivers:** R1
**Depends on:** none
**Adds:** `docs/factory-trial-hint.md`
**Size:** ~3

**Files:**

- Create: `docs/factory-trial-hint.md`

- [x] **Step 1: Run the check and see it fail**

From the repository root:

```bash
diff docs/factory-trial-hint.md - <<'EOF'
# Factory trial hint

Read your project's stop table (`docs/stop-table.md`) before `/factory` starts any workers: it decides which questions `/factory` answers without asking you.
EOF
```

Expected: `No such file or directory`, exit code 2.

- [x] **Step 2: Create `docs/factory-trial-hint.md`** with exactly the three lines between the `EOF` marks of step 1: the
      title, an empty line, and the sentence on one line.

- [x] **Step 3: Format it and run the check again**

Run `nix develop -c treefmt docs/factory-trial-hint.md`, then the command of step 1.
Expected: `diff` prints nothing and exits 0.

- [x] **Step 4: Check that nothing else changed**

Run: `git status --short -- . ':!docs/features/factory-trial-hint'`
Expected: only `?? docs/factory-trial-hint.md`.

- [x] **Step 5: Commit**

This machine has no git identity, so the command passes one for this commit only. Don't change any git setting.

```bash
git add -- docs/factory-trial-hint.md
git -c user.name="$(git log -1 --format=%an 27bd9a82)" -c user.email="$(git log -1 --format=%ae 27bd9a82)" \
  commit -m "docs: add the factory trial hint"
```

Expected: the commit hook passes, and `git show --stat --format=%an HEAD` lists the one file.

### Task 2: Change when to read the table

Built as ef84f60a.

**Does:** Changes the hint so that it says to read the stop table before you run `/factory`, not before it starts workers.
**Delivers:** R1
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~2

**Files:**

- Modify: `docs/factory-trial-hint.md`

- [x] **Step 1: Run the check and see it fail**

From the repository root:

```bash
diff docs/factory-trial-hint.md - <<'EOF'
# Factory trial hint

Read your project's stop table (`docs/stop-table.md`) before you run `/factory`: it decides which questions `/factory` answers without asking you.
EOF
```

Expected: exit code 1, and line 3 is the only difference.

- [x] **Step 2: In line 3 of `docs/factory-trial-hint.md`,** replace "before `/factory` starts any workers" with "before you
      run `/factory`", on the same line, and change nothing else.

- [x] **Step 3: Format it and run the check again**

Run `nix develop -c treefmt docs/factory-trial-hint.md`, then the command of step 1.
Expected: `diff` prints nothing and exits 0.

- [x] **Step 4: Check that nothing else changed**

Run: `git status --short -- . ':!docs/features/factory-trial-hint'`
Expected: only ` M docs/factory-trial-hint.md`.

- [x] **Step 5: Commit**

This machine has no git identity, so the command passes one for this commit only. Don't change any git setting.

```bash
git add -- docs/factory-trial-hint.md
git -c user.name="$(git log -1 --format=%an 27bd9a82)" -c user.email="$(git log -1 --format=%ae 27bd9a82)" \
  commit -m "docs: say to read the stop table before you run /factory"
```

Expected: the commit hook passes, and `git show --stat --format=%an HEAD` lists the one file.
