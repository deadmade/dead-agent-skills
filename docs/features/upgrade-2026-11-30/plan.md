# Finish the Dependabot PRs (2026-11-30): plan

<!-- glance -->
```
Plan: Finish the Dependabot PRs (2026-11-30): plan · 2 tasks · ~0 lines · 8 files
 1  [1 Merge the four Dependab…]
 2  [2 Run the full suite ←1]

#  does                                                          files  adds         size
1  brings all four dependency updates onto one branch, each as…  7      nothing new  ~0
2  proves the merged updates pass every local check, including…  1      nothing new  ~0
```
<!-- /glance -->

**Goal:** land Dependabot PRs #191–#194 on one branch, verified by the full local suite, so a merge to `main` closes
all four PRs (their head commits become part of `main`).

**Architecture:** no code changes. The break map (flow.md **Findings**) finds no call site that the bumps change.
Each Dependabot branch is merged as is (`git merge --no-ff`), so its commit stays reachable and GitHub marks the PR
merged on push.

## Global Constraints

- A failed install or restore stops the task: report `NEEDS_CONTEXT` with the package manager's error.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- Dependabot's commits are merged unchanged; a fix the suite asks for is a deviation.
- Stack skill: `rust-skills:rust-best-practices` (only if a Rust fix becomes necessary).
- On Windows, cargo runs from PowerShell with vcvars64 loaded.

## Test seams

- `npm test`: the repository's one test list (check-repo, compiler, installer). Catches manifest/lockfile drift and
  the `@types/node` bump. Misses Rust and the headroom server.
- `cargo test --workspace --locked` + clippy + fmt: the Rust workspace. Catches API breaks from dom_smoothie 0.20,
  rmcp 3.12 and the patch crates. Misses extraction-quality changes on live pages.
- headroom-trim server `uv run --locked python -m unittest discover -s tests`: the only check of headroom-ai 0.45
  (CI doesn't run it). Misses compression-ratio drift on real tool output.
- CI on the PRs (`crates.yml` nix job): the only check of install-nix-action v32. Already green on #191.

### Task 1: Merge the four Dependabot branches

**Does:** brings all four dependency updates onto one branch, each as a merge of its Dependabot branch.
**Depends on:** none
**Adds:** nothing new
**Size:** ~0

**Files:**
- Modify: `.github/workflows/crates.yml`
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `plugins/opt-in/headroom-trim/server/pyproject.toml`
- Modify: `plugins/opt-in/headroom-trim/server/uv.lock`
- Modify: `Cargo.toml`
- Modify: `Cargo.lock`

Steps:
1. `git merge --no-ff` each of `origin/dependabot/github_actions/actions-5ed297bab1`,
   `origin/dependabot/npm_and_yarn/npm-16631b99ac`, `origin/dependabot/uv/plugins/opt-in/headroom-trim/server/uv-954890ffce`,
   `origin/dependabot/cargo/cargo-eafcbbd542`.
2. Check: `npm ci`, `cargo fetch --locked`, `uv sync --locked` (headroom server, environment outside the repo) all
   succeed.

(Size ~0: the lines are Dependabot's, not this task's.)

### Task 2: Run the full suite

**Does:** proves the merged updates pass every local check, including the headroom server tests CI skips.
**Depends on:** Task 1
**Adds:** nothing new
**Size:** ~0

**Files:**
- none

Steps:
1. `npm test` (compare failures with the 5 known symlink EPERM tests).
2. `cargo build --locked -p web-mcp --bin fake-agent-browser`, `cargo test --workspace --locked`,
   `cargo clippy --workspace --all-targets --locked -- -D warnings`, `cargo fmt --all -- --check`.
3. headroom server: `uv run --locked python -m unittest discover -s tests` with `UV_PROJECT_ENVIRONMENT` outside the repo.
