---
flow: fix
phase: done
now: 'Done: PR opened for web-mcp-browser-warning-bars.'
---

# web-mcp browser warning bars: flow

## Request

> Hey, when I open the web-mcp here I always get a warning. Could we fix this?

> I noticed this warning either only shows up in claude destkop or only once

> then lets fix it :)

## Artifacts

## Gates

- Gate 1, cause approved: 2026-12-15
- Gate 2, review report: 2026-12-15 (fix A kept, finding 1 picked)

## Skipped

- pstack `how` and `blast-radius` agents: the path is one config string, read inline.
- Review: fresh verifier; the main session read the one finding in Chromium's source.

## Grounding

- `tools/web/browser-core/src/profile.rs:197` (`owner_config`) holds the window's launch switches; its one caller outside
  tests is `window.rs:84`. The test `owner_config_is_exact` (`profile.rs:764`) pins the string.
- ADR 0009 is why `--disable-blink-features=AutomationControlled` is there: it must stay, and `navigator.webdriver` must
  stay `false`. The web-mcp README repeats the switch.
- `origin/main` has the same switch line. `upgrade-run` is mid-merge with six conflicted files, so the fix starts from
  `origin/main`.
- Chromium main, `chrome/browser/ui/startup/infobar_utils.cc`: the bad-flags bar is added once per browser process
  (`static bool infobars_shown`), which fits "only once".
- Chromium main, `components/infobars/core/infobar_manager.cc`: `--disable-infobars` works in Chrome for Testing
  (other builds also need `--headless`) and hides every bar except
  confirm bars with buttons, so the tab-sharing bar (with its Stop button) and the notice about intercepted HTTPS go too
  (corrected by the review; the option below was shown to the user with "bars with buttons still appear").

## Findings

Reproduction: Chrome for Testing 159.0.8154.59, Windows, fresh scratch profile, headed, web-mcp's main switches; bar
texts read through UI Automation, `navigator.webdriver` through CDP. One run each, the first row two.

| extra switches                                          | unsupported-flag bar | Chrome for Testing bar | webdriver |
| ------------------------------------------------------- | -------------------- | ---------------------- | --------- |
| `--disable-blink-features=AutomationControlled` (today) | yes                  | yes                    | false     |
| none                                                    | no                   | yes                    | true      |
| today + `--test-type`                                   | no                   | yes                    | false     |
| today + `--test-type=gpu`                               | no                   | no                     | false     |
| today + `--disable-infobars`                            | no                   | no                     | false     |
| `--disable-features=AutomationControlled`               | no                   | yes                    | true      |

Proof by a fresh agent, 2026-12-15: without the switch `owner_config_is_exact` fails on the args comparison and the
real web-mcp window shows the Chrome for Testing bar; with it the test passes and the window shows no bar. `webdriver`
is `false` both times. The flag bar sits on the first blank tab, so only the scratch runs above show it.

Checks: `cargo test --workspace`, clippy, fmt green; `npm test` has 7 failures, all `EPERM symlink` (this machine lacks
symlink rights; AGENTS.md names the case).

Cause: Chrome lists `--disable-blink-features=AutomationControlled` as an unsupported switch and shows a bar for it;
Chrome for Testing adds its own bar. web-mcp passes nothing that turns either off.

## Options

### Fix

Picked: A, hide both bars with `--disable-infobars`.

- A (recommended): add `--disable-infobars`. Both bars go; most bars with buttons stay (see Grounding). No effect in Helium or Chromium.
  Files: `tools/web/browser-core/src/profile.rs` (switch and its test), `plugins/shared/web-mcp/README.md`.
- B: add `--test-type`. Only the unsupported-flag bar goes; Chromium's source checks the switch in every build, so
  Helium and Chromium should follow (not measured). It also marks the browser as a test run. Same files.
- C: drop the AutomationControlled switch. Rejected by ADR 0009: `webdriver` turns `true` and searches get blocked.

## Plan review

## Tasks

Task 1: base 596e823096ff3d224894711a88e69f23f8dddc1d, untracked at start: this flow.md; files clean

## Rulings

## Parking lot

## Deviations

## Walkthrough

| goal                                       | plan task | file:line                                   | test                                           |
| ------------------------------------------ | --------- | ------------------------------------------- | ---------------------------------------------- |
| no warning bars, `webdriver` stays `false` | Task 1    | `tools/web/browser-core/src/profile.rs:198` | `owner_config_is_exact`; real-window run above |

## Review

Verdict: 1 to fix before merge. [Audit](../../audits/2026-12-15-review-web-mcp-browser-warning-bars.md).

## Learned

- [docs/solutions/chrome-warns-about-an-unsupported-command-line-flag.md](../../solutions/chrome-warns-about-an-unsupported-command-line-flag.md)

## Run verdict

Worked as a whole: yes; clean: yes (pre-existing red check: 7 `npm test` symlink tests, `EPERM` on this machine). By
Decide's rules, 2026-12-15.
