# Prior art: multi-lens AI review with a verifier

Source check (2026-12-24, a second agent on another model, every link opened): of 9 [source] statements 9 confirmed, 0 not supported, 0 couldn't open; of 7 [inferred] ones 2 didn't follow and are gone; of 39 cited but untagged claims 29 confirmed, 5 partly, 4 not supported and 1 not reproduced. Those are corrected below.

Gaps: No issue threads or postmortems found on pre-existing-finding handling; pitfalls come from docs and two vendor blogs. Semgrep and CodeQL docs cover scanners, not LLM reviewers. The Cloudflare UNIT-REVIEW page was not opened.

## Approaches

### 1. Diff-scoped single pass, then filter

Shape: one reviewer reads the change, a filter or gate drops what is outside it. Users: Cloudflare [DIFF-REVIEW.md](https://github.com/cloudflare/security-audit-skill/blob/main/skills/security-audit/DIFF-REVIEW.md), CodeQL [diff-informed analysis](https://docs.github.com/en/code-security/how-tos/find-and-fix-code-vulnerabilities/scan-from-the-command-line/incremental-analysis), Semgrep [diff-aware scan](https://docs.semgrep.dev/deployment/add-semgrep-to-ci), reviewdog [Filter mode](https://github.com/reviewdog/reviewdog#filter-mode).

- Pre-existing (a): the Anthropic security command says "focus ONLY on security implications newly added by this PR" ([security-review.md](https://raw.githubusercontent.com/anthropics/claude-code-security-review/main/.claude/commands/security-review.md)): drop. Cloudflare parks: a baseline from the last full audit lists known findings, the reviewer names their id and the gate never blocks on them, unless the change makes them worse. reviewdog offers all four choices: `added`, `diff_context`, `file`, `nofilter`. CodeQL reports only added or modified lines.
- Good at: cheap, quiet, fits CI. [source] Cloudflare: "fast, cheap, and quiet on a safe change".
- Costs: misses a defect whose cause is outside the diff. [source] Cloudflare "Limits": distant-system defects are found only if the threat model states the invariant. reviewdog: a finding on an unchanged line in a changed file is dropped by the default `added` mode (SARIF note).
- Bad fit: a whole-repo audit [inferred].

### 2. Parallel lenses, then confidence filter or verifier

Shape: several agents with different angles, a scoring or verify step, then dedupe and rank. Users: Anthropic's [security review](https://github.com/anthropics/claude-code-security-review) (one finder, then one agent per finding), its [code-review plugin](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/code-review) and the hosted [Code Review](https://code.claude.com/docs/en/code-review).

- Pre-existing (a): the plugin lists "Pre-existing issues not introduced in PR" under filtered false positives: drop. The hosted service marks: severity "Pre-existing" next to Important and Nit ([severity levels](https://code.claude.com/docs/en/code-review-pull-requests.md#severity-levels)); a re-review "posts fewer nits and pre-existing findings" ([what a later review covers](https://code.claude.com/docs/en/code-review-pull-requests.md#what-a-later-review-covers)).
- Finding limits and exclusions: the plugin's command has validation agents check each finding and drops the unvalidated ones; `REVIEW.md` can cap nits and list skipped paths ([customize](https://code.claude.com/docs/en/code-review-customize.md#example-review-md)). It is read from the base or the default branch, never from the change.
- Good at: breadth, low noise. [source] the vendor reports under 1% of findings marked incorrect ([article](https://claude.com/resources/articles/code-review), vendor claim).
- Costs: [source] $15-25 per review on average (same article).
- Bad fit: a tight budget, or when the verifier shares the finder's blind spots [inferred]. Cloudflare's [blog](https://blog.cloudflare.com/build-your-own-vulnerability-harness) says it uses a different model for validation (vendor blog).

### 3. Whole-repo audit: units, hunters, independent verifier

Shape: split into units, one reviewer per unit, candidates to agents that did not find them (one per candidate in the six-phase audit, one per 10 findings in the default audit). Users: Cloudflare [security-audit SKILL.md](https://github.com/cloudflare/security-audit-skill/blob/main/skills/security-audit/SKILL.md).

- Security, one change vs repo (b): the diff review is one agent, minutes, "defects that the change brings"; the unit review is about 12 files per reviewer, 50-65 agents, for "defects whose cause and missing control are in the same few files" (SKILL.md workflow table).
- No code run (b): the default audit "runs no code", and findings are "strong leads from reading the code, not proof" ([README](https://github.com/cloudflare/security-audit-skill)). Its second check gives `confirmed`, `unclear` or refuted. The six-phase audit's records are `confirmed`, `needs_validation` or `rejected`; "`needs_validation` is never a parking place for a speculative idea" and overall severity "cannot exceed demonstrated impact" ([VALIDATION-AND-REPORTING.md](https://github.com/cloudflare/security-audit-skill/blob/main/skills/security-audit/VALIDATION-AND-REPORTING.md)).
- Anthropic's security-review command instead uses numeric confidence (below 0.7 or below 8 of 10 dropped) and reads code without running commands (security-review.md).
- Costs: [source] $17-51 and 1-2.5 h for a medium repo; two runs find different defects (README).
- Bad fit: running all of it often [inferred].

### 4. One agent per claim, independent refuters

Shape: split documents into checkable requirements, one agent each, separate agents try to refute each divergence. Users: Trail of Bits [spec-to-code-compliance](https://trailofbits.com/skills/spec-to-code-compliance/) (c).

- [source] Same page: checking inline fails because "the first few get a real check and the rest get a plausible one". Divergences go to two agents that did not produce them, one re-reading code and one the document; either can drop it. Records need lines read and searches run, so an `absent` verdict shows its search.
- Limits: requirements below the fan-out cut are listed as `notChecked`; a divergence whose refuters both failed is `unverified`.
- Costs: many agents [inferred]. Bad fit: a few claims [inferred], or no authoritative document ("Not for code with no documentation").
- Blind spot: a per-claim pass cannot find behaviour no document mentions (same page).

## Vendored and generated files (d)

- CodeRabbit skips lock files, generated code, minified output by default; [path filters](https://docs.coderabbit.ai/pr-reviews/which-files.md): exclusions win, and one include pattern turns the list into an allowlist.
- Cloudflare's packet builder lists vendored, generated, lock, binary files without their diff; unlisted names such as `deps` or `lib` are reviewed (DIFF-REVIEW "Limits"). Exit 10 means nothing to review.
- Anthropic: exclusions go in `REVIEW.md`; its security command also excludes docs and test-only files.
- CodeQL `paths-ignore` applies only to interpreted languages or `build-mode: none` (blog excerpt, [ajayk.sh](https://www.ajayk.sh/blog/semgrep-codeql-github-actions-guide/), blog).

## Pitfalls

- Findings the reviewer places on a line outside the diff: GitHub's review API cannot post them, so reviewdog falls back to annotations (Filter Mode Support Table).
- A diff too large for the packet: Cloudflare's gate exits 4 when nothing else blocks, rather than pass a partial review.
- Self-grading: "If a Hunter is allowed to grade its own homework, it will confidently validate everything" (Cloudflare blog, vendor).
- Code-only review makes plausible-looking false positives, for instance a mass-assignment claim that a running app disproved ([ProjectDiscovery blog](https://projectdiscovery.io/blog/ai-code-review-vs-neo), competitor blog).
- The action "is not hardened against prompt injection" (claude-code-security-review README, "Security Considerations").
- `run-every-commit` "may increase false positives" on PRs with many commits (same README).
