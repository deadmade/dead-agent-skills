# Review: web-mcp-browser-warning-bars

branch: web-mcp-browser-warning-bars ← origin/main (596e8230), 2 files, +8 −3, uncommitted

Lenses: correctness, lean, tests, docs, security, combined in one agent; the neutral correctness brief ran because the
tree is uncommitted. Skipped: risk and naming (no public interface, no new names).

## Findings

| #   | severity | where                                 | finding                                                                                                                                                                                    | evidence                                                                                                                                                                                                                                                                            | fix (recommended)                   | bucket           |
| --- | -------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------- |
| 1   | low      | `plugins/shared/web-mcp/README.md:95` | "It hides only bars without buttons" is false: the bar with the Stop button, shown while a tab is shared, goes too, and so does the notice that a known certificate is intercepting HTTPS. | confirmed, read at Chromium 159.0.8154.59, not run: `InfoBarManager::ShouldShowInfoBar` keeps only confirm bars with buttons; `TabSharingInfoBarDelegate` derives from `InfoBarDelegate`; `KnownInterceptionDisclosureInfoBarDelegate::GetButtons` returns `BUTTON_NONE` on desktop | keep the switch, correct the README | fix before merge |

Dropped: 0.

Picks: 1

Fixed 2026-12-15: 1

## Tasks

Fix 1: base 596e8230 plus the uncommitted fix; files clean

## Skipped

- Fresh verifier: the one finding was read in Chromium's source by the main session instead.
