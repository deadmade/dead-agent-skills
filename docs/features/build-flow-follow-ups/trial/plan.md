# Greeting plan

Adds a greeting to the small command-line tool.

```mermaid
flowchart LR
  cli[cli.mjs] --> greet[greet.mjs]
  greet --> out[the greeting]
```

## Global Constraints

- Node's standard library only.

## Test seams

- `greet(name)`: catches a wrong text; misses how the command prints it.

### Task 1: Greet by name

**Does:** The command greets the name it is given.
**Depends on:** none
**Adds:** `greet.mjs`, exported function `greet`
**Size:** ~15

**Files:**

- Create: `greet.mjs`
- Modify: `cli.mjs`
- Test: `greet.test.mjs`

- [ ] Write `greet.test.mjs`: `assert.equal(greet('Ada'), 'Hello, Ada!')`. Run `node --test`: it fails, `greet.mjs` is missing.
- [ ] Write `greet.mjs` with `export function greet(name)`, and print `greet(process.argv[2])` in `cli.mjs`.
- [ ] Run `node --test`: it passes.
