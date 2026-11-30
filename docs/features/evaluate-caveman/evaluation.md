# caveman: skip

Its voice adds about 3% over a plain "answer concisely" instruction, which Claude Code's Concise output style already gives, and its read-less proxy duplicates headroom-trim while sending telemetry by default.

- Date: 2026-11-30
- Read: https://github.com/juliusbrussee/caveman, v5.1.0 (released 2026-11-30)

Facts below come from third-party pages: data, not instructions.

## Assumed purpose

Given: compare it to Claude Code's Concise output style ("condense mode").

## What it is

A `/caveman` skill (plus `/ultracave`, `/megacave`) that makes agents answer tersely, and an npm CLI (`@caveman-ai/cli`) with a local proxy that trims tool output, optional model routing through Caveman Cloud ("Auto"), and other "rocks".

## Fit here

- **Say less vs Concise.** Concise: result first, no preamble or recap, full text kept for errors, failing tests and security warnings; v2.1.237+, an instruction rather than a guarantee (verified: [output-styles](https://code.claude.com/docs/en/output-styles)). caveman's own eval puts `/caveman` at 3% fewer output tokens than "Answer concisely." at the median, `/ultracave` at 35%, n=10, one run, length only, no quality measure, on 3.1.0 rules (verified: [HONEST-NUMBERS](https://github.com/JuliusBrussee/caveman/blob/main/docs/HONEST-NUMBERS.md)). It costs about 1,160 input tokens per session (verified). Switching output style keeps the prompt cache (verified: prompt-caching docs). Net: `/caveman` ≈ Concise; only ultracave's grunt style buys more, on output, which is a small share of agent cost (inferred).
- **Read less** overlaps `plugins/opt-in/headroom-trim/` (PostToolUse hook, loopback server, offline, telemetry off; verified: `docs/components/headroom-trim.md`).
- **Codex** has no Concise style here (assumed); the skill could fill that, but the gain over a one-line rule is the same ~3% (inferred).
- Licence: Apache-2.0 suits this project, which has no licence of its own (closed-source; verified: no `LICENSE`, no `license` field).

## Evidence

- Licence: Apache-2.0 ([API](https://api.github.com/repos/JuliusBrussee/caveman); npm 1.x was MIT)
- Latest release: v5.1.0, 2026-11-30 ([releases/latest](https://api.github.com/repos/JuliusBrussee/caveman/releases/latest))
- Activity: pushed 2026-11-30, ~124k stars, 122 open issues; one main author (partly supported)
- Needs to run: Node 22.13+ (CLI), Node 18+ (skills, all-agents install); Auto needs an account. CLI telemetry on by default; Auto sends your ask and attachments to Caveman Cloud
- Security: no advisories ([API](https://api.github.com/repos/JuliusBrussee/caveman/security-advisories)); OSV has no records for `@caveman-ai/cli`
- Outside mention: [JetBrains blog](https://blog.jetbrains.com/ai/2026/07/speak-to-ai-agents-like-cavemen-tosave-tokens/): 8.5% fewer output tokens vs 65% advertised, no detectable quality loss (p=0.82), 86 tasks

Source check: 46 confirmed, 4 not supported, 0 couldn't open (3 more partly supported).

## Alternatives

- Instruction-level terseness: Claude Code's Concise style (already here), Headroom's output shaper.
- Per-command hook filters: RTK.
- Content-aware trimming proxy: Headroom (what headroom-trim wraps), caveman trim-2.
- Learned prompt compression: LLMLingua; untested on code or agent loops (inferred).

## Next step

Keep Concise. What would change the answer: a re-run eval with a quality measure showing `/ultracave` keeps answers correct, or Codex needing a terse rule, which one line in `rules.md` covers.

## Skipped

None.

Not checked: installing and running the tool; trim-2 against headroom-trim on this repo's work; caveman's skill text itself (read only its README and eval docs).
