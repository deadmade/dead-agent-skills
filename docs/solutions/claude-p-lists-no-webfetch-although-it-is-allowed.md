# claude -p lists no WebFetch tool although --allowedTools names it

- **Seen:** 2027-01-01, Claude Code 2.1.358 with a claude.ai login, while preparing /tutor's leak test: with `WebFetch`
  in `--allowedTools` the init event's `tools` held no `WebFetch`, only its `agents` a `web-fetch` agent. /tutor's write
  block refuses agents, so the tutor could have opened no page; that is concluded from the list, not tried, because the
  network was blocked (at no cost).
- **Cause:** with that login Claude Code gives page reading to its `web-fetch` agent instead of the tool; an allow rule
  doesn't bring the tool back. Other logins were not tried.
- **Fix:** add `--disallowedTools 'Agent(web-fetch)'` beside `WebFetch` in `--allowedTools`; then the tool is listed
  (`scripts/tutor-leaks.mjs`, branch `other-flows-follow-ups`). That a page really opens was not tried: it needs a billed
  run.
- **Spot it next time:** read the init event's `tools` before the first reply and stop when a tool the run needs is missing,
  as the leak test does now.
