# A fix to a mask pattern of /audit-prompts shows a secret the old pattern hid

- **Seen:** 2026-12-24, `MASKS` in `plugins/flows/skills/audit-prompts/scripts/prompts.mjs`. Dropping `client_secret` from
  the names (ea4ba72e) and two fixes for the word after "Bearer" (9a7ae6ca, ab61d8dc) each passed every test, and each
  showed a secret that was hidden before.
- **Cause:** one pattern has effects elsewhere that no test held. The masks run one after the other over the same text, so a
  mask that takes a little more or less, such as the closing quote of `"Bearer "`, takes away the name or the quote that a
  later mask needs. And `client_secret` looked redundant beside `secret`, but the part before a key word may have only 40
  characters, so names of 47 to 53 characters no longer matched.
- **Fix:** d2a064b3 for the name; b865ad4a for "Bearer", chosen by comparing scripts instead of by reading the pattern.
- **Spot it next time:** before you commit a change to `MASKS`, save the old script (`git show main:<path>`) and run both
  over some 100,000 generated texts: secret names, separators, quotes, "Bearer" and a known secret, mixed as code, YAML,
  JSON and prose. Read each text whose secret the old one hides and the new one shows. Time it on 100,000 characters too.
