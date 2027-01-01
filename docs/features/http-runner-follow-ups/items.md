# http-runner-follow-ups: the parked items

The parked follow-ups of http-runner: the gaps in hiding secrets, logins per host and port, dot segments from replies, and limits on nested XML and XPath.

Where this list comes from: the user asked to do "all the parking lot stuff we havent done yet". The supervisor of /factory had every parked line of the runs under `docs/features/`, of the review reports under `docs/audits/` and of "Ideas that still apply" in `docs/history.md` checked against the code of origin/main at 79cf1918 (release 0.7.0) on 2026-12-24: one reader per source, and a second reader for every verdict that was not "open". Lines that were done, dropped by the user or gone are left out. This file holds the open ones that belong to this task.

How far to trust it: each **What** is the parked line in plain words, by the reader, not the user's wording; **Source** names the user's own line. **Seen** is what a reader read in the code (inferred from reading, unless it says measured); check it again before you build on it. **Files** are a guess at what a change touches. **Choice open** means the reader saw a choice between approaches that changes what users get: that choice is the user's. An item that turns out done or wrong: say so with the evidence and leave it out.

## 1. hv-11a

- **What:** http-runner hides a typed secret in every spelling it knows, but not when a reply writes an ordinary character percent-encoded (`%7E` for `~`) or as a zero-padded number entity (`&#039;` for `'`). A reply that echoes the secret that way shows it to the agent and in the saved file.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/http-runner/src/mask.rs:99-102: `let mut hex = vec![format!("&#x{n:X};"), json_u]; if !unreserved(c) { hex.push(percent(c)); }` so a percent form exists only for characters outside `A-Za-z0-9-._~`; :103 `format!("&#{n};")` is the only decimal entity, without leading zeros. The tests at mask.rs:327-334 cover `&#38;` and `&#x26;` only. The http-runner sources have had no logic change since 9a30ff7b/76ebab09 (later commits: dependencies, theme, allocator).
- **Files:** `tools/http-runner/src/mask.rs`, `plugins/opt-in/mcp/http-runner/README.md`
- **Note:** Leading zeros are unbounded (`&#0039;`, `&#x0027;`), so match them in `end_at` by skipping zeros, not by listing spellings. More spellings per character cost masking time, and masking time was already a measured problem (a reply with many values is withheld, extract.rs:13-15): measure before and after. The README's list 'Masking does not catch' should match the result.

## 2. hv-11b

- **What:** http-runner scans a reply for credential-like values only when the request carried a secret. That check compares exact text, so a token an XML reply pads with spaces or line breaks is not recognised when a later request sends it in a URL or body, and that request's reply is not scanned.
- **Source:** `docs/history.md`
- **Kind and size:** bug, tiny
- **Seen:** tools/http-runner/src/extract.rs:279 the scan stores `text.trim().to_owned()`, while a reference returns the untrimmed node text (extract.rs:101 `node.string_value()`). tools/http-runner/src/run.rs:432-445 `carries_masked`: `.is_some_and(|value| self.masker.holds(&value))`, and :528 `Part::Reply { .. } => self.masker.holds(&value)`; `holds` is an exact set lookup (mask.rs:227-229).
- **Files:** `tools/http-runner/src/run.rs`, `tools/http-runner/tests/run.rs`
- **Note:** The old review's fix: compare with `Masker::apply(value) != value` in both places (run.rs:442 and :528; the second also decides whether a digit run is registered). Only XML is affected: JSON strings are stored untrimmed.

## 3. hv-11c

- **What:** When an XML reply splits an element's text with a comment or a CDATA section, http-runner joins the pieces into one value. The mask then looks for the joined value, which the reply text never contains, so the secret stays readable.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/http-runner/src/extract.rs:273-279: for an element without element children, `children.iter().filter_map(|c| c.text()).map(|t| t.text()).collect()` joins all its text runs. `joins_text` (:111-117) refuses only elements with element children and the root, so a reference to such a leaf also returns the joined text (:101). No test has a comment or CDATA inside a credential element.
- **Files:** `tools/http-runner/src/extract.rs`, `plugins/opt-in/mcp/http-runner/README.md`
- **Note:** The old note is marked 'inferred': first write the failing test (`<token>12<!--x-->34</token>` and a CDATA variant; check how sxd-document reports CDATA). Options: add every single run to the mask as well, or refuse a reference to, and withhold a reply with, a credential element that has more than one text child. Short runs under four characters are never masked (mask.rs:10), which limits the first option.

## 4. hv-11d

- **What:** http-runner decodes a reply by the character set its Content-Type names. A reply that says Latin-1 but really sends UTF-8 turns a typed secret with non-ASCII characters into garbled text the mask does not match, so it stays readable.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/http-runner/src/run.rs:834-852 `decode`: takes `charset` from the Content-Type, `Encoding::for_label(..).unwrap_or(UTF_8)`, `encoding.decode(bytes)`; the masker then runs on that text only (run.rs:807-831). No test sends a wrong charset.
- **Files:** `tools/http-runner/src/run.rs`, `tools/http-runner/tests/run.rs`, `plugins/opt-in/mcp/http-runner/README.md`
- **Note:** Only secrets with non-ASCII characters are affected. Options: also mask the secret's UTF-8 bytes as read in the declared charset (a derived value per secret), or when the bytes are valid UTF-8 and the declared charset differs, mask both decodings. The reverse case (declared UTF-8, sent Latin-1) decodes lossily and needs the same look.

## 5. hv-11e

- **What:** http-runner masks a credential-named JSON number by its text. A number larger than 64 bits, or written with an exponent, is read as a floating-point value, so the text it looks for (`1.8446744073709552e19`) is not what the reply holds, and the number stays readable.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/http-runner/src/extract.rs:250 `Json::Number(n) if credential_name(key) => found.push(n.to_string())`; a reference has the same path at :67 `Some(other) => Ok(other.to_string())`. Cargo.toml:45 `serde_json = "1"` and tools/http-runner/Cargo.toml use no `arbitrary_precision` feature.
- **Files:** `tools/http-runner/src/extract.rs`, `tools/http-runner/Cargo.toml`, `Cargo.toml`
- **Note:** Trap: the old review's fix, serde_json's `arbitrary_precision`, is a Cargo feature, and features are unified across the workspace build, so web-mcp and ado-mcp would get it too (it changes how `Value` numbers behave and compare). Safer: read the number's raw text for this one walk (`serde_json::value::RawValue` or a small scan). A reference that passes the number on (`other.to_string()`) would also send a changed value to the next request.

## 6. hv-11f

- **What:** Within one run, http-runner learns some secrets only when a later request is filled in (a digit-only secret joined to other digits). A reply of an earlier request in the same run that echoed it was already saved and returned, so it stays readable there.
- **Source:** `docs/history.md`
- **Kind and size:** bug, medium
- **Seen:** tools/http-runner/src/run.rs:536-539: 'A digit-only value matches only where no digit adjoins it, so one joined to digits needs its whole run masked' then `self.masker.add(digit_run(&out, span))` inside `fill`, which runs per request (:388, :457-481); earlier exchanges were written at :411 `replies::save(..)` and never rewritten. The same holds for the Basic header's Base64, marked `// shortcut: noted when sent, so it misses a Basic header later in the chain` at run.rs:470.
- **Files:** `tools/http-runner/src/run.rs`, `tools/http-runner/src/replies.rs`, `tools/http-runner/tests/run.rs`, `plugins/opt-in/mcp/http-runner/README.md`
- **Note:** For typed secrets the joined run and the Base64 can be worked out from the file before anything is sent (walk the whole chain first); for a value that comes from a reply it cannot, so the earlier saved files of this run would have to be masked again at the end, and the text already returned to the agent for earlier requests is only in 'Ran first' lines, not bodies. README line 'A file saved by an earlier run, which a later run never rewrites' is a different, documented limit.

## 7. hv-12

- **What:** http-runner saves a login per host name. A request to another port of an already confirmed host gets the saved login without asking the user, and one confirmation of `localhost` covers every local service. Save and confirm a login per host and port.
- **Source:** `docs/history.md`
- **Kind and size:** bug, medium
- **Seen:** tools/http-runner/src/store.rs:11-12: 'The saved logins: host, then value name, then the typed value. A host with a key is confirmed.' (`BTreeMap<String, …>` keyed by host). tools/http-runner/src/run.rs:188-196 groups a chain by `request.origin.host` alone, and :504-508 reads a secret by `(request.origin.host, secret)`. `Origin` already carries the port (tools/http-runner/src/parse.rs:43-49) but no key uses it. plugins/opt-in/mcp/http-runner/README.md:25: 'it asks once per host'. GLOSSARY.md:467-468 defines a confirmed host as 'A host name the user has approved'. No commit has changed store.rs or run.rs since 9a30ff7b apart from CI and theme work.
- **Files:** `tools/http-runner/src/store.rs`, `tools/http-runner/src/run.rs`, `tools/http-runner/src/login_page.rs`, `tools/http-runner/tests/common/mod.rs`, `tools/http-runner/tests/run.rs`, `tools/http-runner/tests/login_page.rs`, `plugins/opt-in/mcp/http-runner/README.md`, `plugins/opt-in/mcp/http-runner/skills/http-runner/SKILL.md`, `docs/components/http-runner.md`, `GLOSSARY.md`
- **Note:** Files corrected: added `tests/common/mod.rs` and `GLOSSARY.md`. The test rig seeds the store by bare host name (`seeded_store`, tests/common/mod.rs:163-173; `LOCAL` in tests/run.rs:17) while the fake carrier listens on a random port (tests/common/mod.rs:66-89), so the seeding must learn the port. The login page's form fields are named `<host>/<name>` (login_page.rs:263) and the foreign-value check compares hosts (run.rs:544-549); both follow the key. Decide what happens to entries already in a user's `logins.json`, which are keyed by host only: read them as the scheme's default port, or ask again. The README tells users to delete 'the host's entry' by hand (README.md:26-27), so the file's format is user-visible.

## 8. hv-13

- **What:** http-runner fills values from earlier replies into a request's address. A reply value of `.` or `..` is put into the path unchanged and changes which page on the host is called. Refuse such a value in an address.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/http-runner/src/run.rs:457-458 `let path = self.fill(request, &request.path, Place::Url)?; let url = format!("{scheme}://{}{port}{path}", ...)`; `escape` for `Place::Url` leaves unreserved characters, and `.` is one (tools/http-runner/src/mask.rs:34-43, :57-59). `fill` (run.rs:507-519) checks a reply value only with `refuse_foreign`. `grep '"\.\."'` in tools/http-runner/src finds no dot-segment check; the URL string goes to reqwest (run.rs:566), whose URL parser resolves `..`.
- **Files:** `tools/http-runner/src/run.rs`, `tools/http-runner/tests/run.rs`, `plugins/opt-in/mcp/http-runner/README.md`
- **Note:** Check the filled path segment, not the value alone: a literal `.` next to a reference whose value is `.` also makes `..`. `/` in a value is already percent-encoded, so only whole segments matter. `fill` knows the place and the part kind, so no new `Place` is needed (the reason it was parked). The host stays fixed, so the reach is another path on a confirmed host.

## 9. hv-14a

- **What:** http-runner parses an XML reply before it checks how deeply it is nested, and the parser's time grows with the square of the depth. A hostile reply can take longer than the call's time limit (40,000 levels took 11 s in a debug build) and delay the server's exit.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/http-runner/src/extract.rs:84-91: `sxd_document::parser::parse(body)` first, `if too_deep(document)` after it. The credential scan parses with no depth check at all: extract.rs:262-265 `xml_credentials` calls `sxd_document::parser::parse(body)`. The tests at :447-457 check only that a deep reply is refused, not how long it takes.
- **Files:** `tools/http-runner/src/extract.rs`, `tools/http-runner/src/run.rs`, `plugins/opt-in/mcp/http-runner/README.md`
- **Note:** A cheap text scan of open and close tags before the parse can count depth (it may differ from the parser on comments, CDATA and quoted `<`, so count generously and keep `too_deep` after the parse). Masking already runs on a blocking thread under a timeout (run.rs:620), but a timed-out thread keeps running; references are also read on the async thread through `read` in `fill` and `carries_masked`. Measure the release build before picking the limit; replies are capped at 32 MiB.

## 10. hv-14b

- **What:** An XPath reference with thousands of nested parentheses overflows the stack in the XPath library and crashes the http-runner server. The path is written by the agent in the `.http` file. Limit the nesting before the path is evaluated.
- **Source:** `docs/history.md`
- **Kind and size:** bug, small
- **Seen:** tools/http-runner/src/extract.rs:71-92 `from_xml`: the path is checked only by `has_prefix` and `computing_call` (:128-151, which looks at the name before each `(` and counts nothing), then goes to `sxd_xpath::evaluate_xpath(&document, path)`. `grep -i 'len() >|too long|MAX|nest'` in tools/http-runner/src/parse.rs finds no limit on a reference's length or depth. No test nests parentheses.
- **Files:** `tools/http-runner/src/extract.rs`
- **Note:** Count the open parentheses and brackets outside quotes (and cap the path length) before parsing; the quote handling exists in `computing_call`. Test it on a small-stack thread like `on_a_small_stack` (extract.rs:434-441); a stack overflow aborts the process, so a wrong test kills the test run. Lower risk than the reply-side items: only the agent's own file can trigger it. `sxd-xpath` is pinned `=0.4.2` (Cargo.toml:49).
