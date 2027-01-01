# http-runner

`plugins/opt-in/mcp/http-runner/` and `tools/http-runner/`: `plugin.json` and the `http-runner` skill for `http-runner`
(Rust), a stdio MCP server with two fixed tools. `run` sends one named request of a VS Code REST Client
`.http` file after the named requests it references, and returns the real reply, which it also saves with its secrets
masked in `http-replies/` beside the file (`extract::credential_values` also masks values named like credentials in a
reply to a request that carried a typed or masked value, and a reply with too many values to mask, over 32 MiB, nested
too deeply to be checked or not masked before the call's deadline is withheld); it takes only a `.http` file.

`generate` writes a starting `.http` file from a local OpenAPI 3 file of at most 8 MiB and never replaces a file. Both
take absolute paths. Built for Windows and Linux x64 only (`crates-build.yml`). The plugin carries it in
`libexec/` and starts it from there directly.

The user types the login for each host and port once on a loopback page the server opens (`login_page.rs`); the values
The user types the login for each host and port once on a loopback page the server opens (`login_page.rs`); the values
live in `logins.json` in `HTTP_RUNNER_DIR`, else the per-user data folder, never in the project. `HTTP_RUNNER_DIR`
reaches the server in Codex too, by the list in `codex-antigravity.ts`. `Origin::login_key` (`parse.rs`) names the
entry: the host alone for https on port 443, else `host:port`. So a login saved before ports counted is one for port
443, and changing the key makes every user type their logins again. The page's colours and fonts come from its generated
theme copy, `src/theme.css`, changed only through `tools/theme/theme.json` and `node scripts/theme-copies.mjs`
(ADR 0024).

What keeps a secret out of a reply and its file:

- `mask.rs` reads the reply's own spelling character by character and compares it, instead of listing the spellings of a
  secret. It reads over comments, processing instructions and CDATA marks, and keeps the marks in pairs.
- `Masker::misread_forms` gives what a secret becomes when UTF-8 and Latin-1 are mixed up: by the API, for two ways of
  reading Latin-1 (windows-1252 as `encoding_rs` reads it, and byte for character), or by this server, in the character
  sets the run has read replies in. It knows no other reading by the API, such as windows-1252 with its five unassigned
  bytes replaced or dropped, or ISO-8859-15 when no reply was read in it. The same forms count when `run.rs` refuses to
  send a value typed for another host or port.
- When a run learns a secret, `remask_earlier` (`run.rs`) masks the files it saved before again from the raw replies,
  before the next request goes out. Without the time for that, or after a reply that had to be checked and wasn't in
  time, it empties them.

Changing which form of a value the mask holds (trimmed, reserialized, misread): add the new form, don't replace the old
one. Changing where a value is trimmed looks like a one-line fix and has made tokens readable that were hidden before,
without a failing test. Compare the old and the new commit on random replies.

`extract.rs` checks its limits before it parses, because the parsers are slow or run out of stack on deep input: an
XPath has at most 1,000 characters and 32 nested brackets, XML at most 256 levels. `nesting` reads the depth with
quick-xml and must never call a deep reply broken that sxd-document can read, or it is shown unchecked. No limit stops
an XPath that is only slow. `fill` (`run.rs`) refuses a reply value that turns a part of the address into `.` or `..`.

Tests run the binary over stdio and the library against a fake carrier (`tests/common/mod.rs`), with a fake browser
(`tests/bin/fake_browser.rs`, a `[[bin]]`). Test-only hooks (debug builds): `HTTP_RUNNER_OPEN` names a program that
opens the login page in place of the system browser, and `HTTP_RUNNER_DEADLINE_MS` replaces the 55 s call deadline.
