# `node scripts/flows-uses.mjs` leaves a formatting-only diff in plugins/catalog.json

- **Seen:** 2026-12-14 (#235), after `node scripts/flows-uses.mjs` with no dependency change: `git diff --stat` shows
  `plugins/catalog.json | 97 +++…---` and every `["a", "b"]` array split one element per line.
- **Cause:** `writeDeps` wrote with `JSON.stringify(x, null, 2)`, which always splits arrays, while treefmt's prettier
  (print width 120) keeps an array on one line when it fits.
- **Fix:** `toJson` in `scripts/flows-uses.mjs` stringifies, then rejoins each array of plain values on one line when
  the line fits in 120 columns; `scripts/flows-uses.test.mjs` checks a rerun leaves both files byte for byte and that a
  list past 120 columns stays split. Branch `flows-uses-catalog-formatting`.
- **Spot it next time:** a script that rewrites a tracked JSON file must leave it unchanged when nothing changed; test
  that by writing to a copy of the real file and comparing bytes.
