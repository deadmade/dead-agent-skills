Source check (2026-12-31, a second model): 27 confirmed, 3 not supported (corrected below), 0 couldn't open.

Gaps: no fetched doc says whether `claude mcp list` starts plugin servers only in a trusted folder. No other project's Windows job running real Claude Code on plugins found. MADR tooling not checked. How rust-cache 2.9.3 logs a denied restore not checked. Claude Code docs are current, not pinned to 2.1.334. Web search engines often timed out.

# Prior art

## a) Release builds without a shared cache

[GitHub](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching): runs restore caches from their own and the default branch; contents are not signed or verified. [source]

| Shape                                                | Used by                                                                                                                                                                                                                                                                            | Cost or bad fit                                                                                                                                                               |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cache-mode: none` on the job                        | [zizmor's advice](https://docs.zizmor.sh/audits/#cache-poisoning) [source]                                                                                                                                                                                                         | Cold build. Set it on the release caller, not the called workflow, so other callers keep caching [inferred]                                                                   |
| `if:` on the cache step, or rust-cache `lookup-only` | zizmor's alternatives [source]                                                                                                                                                                                                                                                     | Guards only that step. Skipping it also drops the `CARGO_INCREMENTAL=0` it sets ([README](https://raw.githubusercontent.com/Swatinem/rust-cache/v2.9.3/README.md)) [inferred] |
| No cache in the release build                        | [ruff](https://raw.githubusercontent.com/astral-sh/ruff/main/.github/workflows/build-binaries.yml), [uv](https://raw.githubusercontent.com/astral-sh/uv/main/.github/workflows/build-release-binaries.yml): `cache: ""`, `sccache: false`, env `ACTIONS_CACHE_MODE: none` [source] | Cold build too. Docs have the runner set that variable, so don't rely on setting it yourself [inferred]                                                                       |

rust-cache `save-if` controls saving only. [source]

## b) `cache-mode`

[Docs](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching), "Controlling cache access" and "in reusable workflows" [source]:

- Workflow or job level; job overrides. Values `read`, `write`, `write-only`, `none`.
- Enforced by scoped cache tokens. `actions/cache` and the toolkit honor it: a skipped restore is a miss, a skipped save is ignored, the step passes. `run` steps don't get `ACTIONS_CACHE_MODE`.
- A caller's explicit value caps the called workflow. A called workflow asking for more fails validation and the run doesn't start.

## c) `actions/cache/restore` 6.1.0

- `cache-hit` is true only for an exact key; `cache-primary-key` is the key you passed ([README](https://raw.githubusercontent.com/actions/cache/v6.1.0/restore/README.md)). [source]
- On a full miss `cache-hit` is empty in the code (the README says `false`), so test `!= 'true'`, never `== 'false'` ([source code](https://raw.githubusercontent.com/actions/cache/v6.1.0/src/restoreImpl.ts)). [source]
- The newest prefix match wins ([docs](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)); npm [example](https://raw.githubusercontent.com/actions/cache/v6.1.0/examples.md#node---npm) uses restore-keys. [source]
- It does pile up: npm [never removes data itself](https://docs.npmjs.com/cli/v11/commands/npm-cache) [source], so each save carries old tarballs forward until eviction or a new key prefix [inferred]. Limits: 7 days unaccessed, 10 GB per repo. [source] `setup-node` [restores by exact key only](https://raw.githubusercontent.com/actions/setup-node/v7.2.0/src/cache-restore.ts) for npm. [source]

## d) Browser with a display

Runner images [26.04](https://raw.githubusercontent.com/actions/runner-images/main/images/ubuntu/Ubuntu2604-Readme.md) and [24.04](https://raw.githubusercontent.com/actions/runner-images/main/images/ubuntu/Ubuntu2404-Readme.md) ship Chrome and Xvfb; 24.04 announces `ubuntu-latest` moves to 26.04 (November 2026). [source]

1. **`xvfb-run` around the test.** [Puppeteer CI](https://raw.githubusercontent.com/puppeteer/puppeteer/main/.github/workflows/ci.yml) (`--auto-servernum`), [Playwright docs](https://playwright.dev/docs/ci#running-headed) [source]. Gives a real `DISPLAY`, so it can show that a server strips or passes it [inferred].
2. **Headless only.** [`--headless`](https://developer.chrome.com/docs/chromium/headless) creates windows without displaying them [source]. Bad fit if display variables are what's tested [inferred].
3. **Downloaded browser.** [chrome-devtools-mcp](https://raw.githubusercontent.com/ChromeDevTools/chrome-devtools-mcp/main/.github/workflows/run-tests.yml), [playwright-mcp](https://raw.githubusercontent.com/microsoft/playwright-mcp/main/.github/workflows/ci.yml) [source]. chrome-devtools-mcp takes the moving `chrome@stable`, so it isn't pinned; costs a download [inferred].

Pitfall: downloaded Chrome hits `No usable sandbox!` under Ubuntu AppArmor; `/opt/google/chrome` has a profile ([Puppeteer](https://pptr.dev/troubleshooting)). [source]

## e) Claude plugins on a Windows runner

- Trust: `projects["<path>"].hasTrustDialogAccepted: true` ([permissions](https://code.claude.com/docs/en/permissions#what-runs-before-you-trust-a-folder)); keyed on the git root, else the start folder. [source] With `CLAUDE_CONFIG_DIR`, `.claude.json` is read [inside it](https://code.claude.com/docs/en/mcp-quickstart#find-your-configuration-on-disk). [source]
- [MCP docs](https://code.claude.com/docs/en/mcp): a failed server doesn't fail `mcp list`, so match the output; failed plugin servers are cached 15 minutes for `-p` runs. [source]
- Pitfall, unverified: one user's side note says that Windows project keys appear to be case-sensitive ([issue search](https://api.github.com/search/issues?q=repo:anthropics/claude-code+hasTrustDialogAccepted+%22mcp+list%22+plugin), issue 76219). The search shows no source for how the trust flag affects `mcp list`; this run measured it (flow.md, Grounding).

1. **Real CLI, seeded trust, grep `mcp list`.** Tests Windows executable resolution. No comparable found; verify trust behaviour in the job [inferred].
2. **Stub `claude`, then smoke-test MCP `initialize`.** [weppy-roblox-mcp](https://raw.githubusercontent.com/hope1026/weppy-roblox-mcp/main/.github/workflows/install-test.yml) [source]. Deterministic, but proves nothing about how Claude launches servers [inferred].

## f) Duplicate ADR numbers

- [konflux](https://raw.githubusercontent.com/konflux-ci/architecture/main/hack/lint-adr-numbers): shell script, fails on duplicates. [local-deep-research](https://raw.githubusercontent.com/LearningCircuit/local-deep-research/main/.pre-commit-hooks/check-adr-numbers.py): pre-commit in CI, deliberately loose filename match. [source]
- [adr-tools](https://raw.githubusercontent.com/npryce/adr-tools/master/src/adr-new) takes max+1 locally [inferred from code]; [log4brains](https://raw.githubusercontent.com/thomvaill/log4brains/master/README.md) avoids numbers to prevent merge issues. [source]
- Two green PRs can still collide after merge; run on main too [inferred].

## g) `.gitattributes`

[git docs](https://git-scm.com/docs/gitattributes): `text=auto` leaves files already committed with CRLF unconverted; `-text` never converts; `eol` applies to text files; later lines override. [source] So: `dir/** text=auto eol=lf`, then `-text` for the deliberate CRLF file. Binaries are auto-detected. [inferred]

## h) Claude Code variables

From [env-vars](https://code.claude.com/docs/en/env-vars) and [authentication](https://code.claude.com/docs/en/authentication#authentication-precedence) [source]:

- Providers: `CLAUDE_CODE_USE_{BEDROCK,VERTEX,FOUNDRY,MANTLE,ANTHROPIC_AWS,ANTHROPIC_GOOGLE_CLOUD}`
- Credentials: `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN`, `CLAUDE_CODE_OAUTH_REFRESH_TOKEN`, `ANTHROPIC_AWS_API_KEY`, `AWS_BEARER_TOKEN_BEDROCK`, `ANTHROPIC_FOUNDRY_API_KEY`, `ANTHROPIC_FOUNDRY_AUTH_TOKEN`
- Profile and federation: `ANTHROPIC_{PROFILE,CONFIG_DIR,FEDERATION_RULE_ID,ORGANIZATION_ID,WORKSPACE_ID,IDENTITY_TOKEN_FILE}`
- Endpoint: `ANTHROPIC_BASE_URL`, `ANTHROPIC_CUSTOM_HEADERS`

Unsetting variables misses stored logins, `apiKeyHelper`, `~/.config/anthropic` profiles and settings `env`; an isolated `HOME` and config dir covers more. [inferred]
