# Windows CI test fails with "does not exist" or a missed match, Linux green: the fixtures arrived as CRLF

- **Seen:** 2026-12-14, `test (windows-latest)`. 15 of 25 tests failed in
  `plugins/shared/diagrams/skills/pages/tests/gate-page.test.mjs` with `plan.md:112: … does not exist`. The job
  had been red on every `main` run since 96081d2d (#222), while ubuntu stayed green.
- **Cause:** GitHub's Windows runners check out with `core.autocrlf=true`, so the text fixtures (`fixtures/gate-page/*.txt`)
  arrive with CRLF. The test parsed and edited them with LF-only patterns: a multiline regex `^```files\n…^```$` and
  `.replace('## Non-goals\n\n', …)`. Neither matched, so the temp repository the test built lacked the paths. The
  product code (`scripts/gate-page.mjs:25`, `:444`) already normalised CRLF.
- **Fix:** read the fixtures with `.replaceAll('\r\n', '\n')`, as `scripts/test.mjs:16` already does, and add one test
  that feeds CRLF text to the product.
- **Spot it next time:** reproduce on Linux by converting the fixtures (`sed -i 's/$/\r/' <fixtures>`) and running
  the test file. A test that reads a checked-in text file and then matches `\n`, or `$` in a multiline regex, needs
  that normalisation. Example files are listed with `eol=lf` in `.gitattributes`: every `fixtures` folder, so a new
  one is covered, and the pages tests' `syntax.json`. `tools/ado-mcp/tests/fixtures/log.txt` keeps its CRLF.
