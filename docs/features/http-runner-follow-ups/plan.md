# http-runner follow-ups: plan

<!-- glance -->

```
Plan: http-runner follow-ups: plan · 8 tasks · ~1425 lines · 30 files
 1  [1 Read a secret's spellin…]  [2 Limits on nested XML an…]
 2  [3 Numbers as the reply wr… ←2]
 3  [4 Padded tokens and a wro… ←1,3]
 4  [5 No `.` or `..` from a r… ←4]
 5  [6 A login per host and po… ←5]
 6  [7 Hide a new secret in th… ←6]
 7  [8 Say what http-runner do… ←7]

#  does                                                          files  adds                            size
1  Hides a secret however the reply writes its characters, als…  1      nothing new                     ~250
2  Refuses an XML reply or an XPath that is nested too deeply …  4      the dependency `quick-xml` fo…  ~190
3  Hides a long or exponent number, and passes it to the next …  2      nothing new                     ~85
4  Recognises a token that an XML reply padded with spaces, an…  3      `Masker::misread_forms(&self,…  ~175
5  Refuses to send a request when a value from a reply would t…  2      nothing new                     ~75
6  Asks for, keeps and sends a login per host and port, and ke…  8      `Origin::login_key(&self) -> …  ~280
7  When a run learns a secret late, removes it from the files …  4      `replies::rewrite(path: &Path…  ~290
8  Brings the README, the skill, the glossary, the component p…  6      nothing new                     ~80
```

<!-- /glance -->

## Design

### Wiring map

| kind            | where                                     | what                                                                                      | req     |
| --------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------- | ------- |
| entry point     | `tools/http-runner/src/run.rs:74`         | `go`: one `run` call, from the file to the result                                         | all     |
| call site       | `tools/http-runner/src/run.rs:188`        | `hosts`: groups the chain by host; becomes host and port                                  | R7      |
| call site       | `tools/http-runner/src/run.rs:432`        | `carries_masked`: decides whether a reply is scanned for credentials                      | R2      |
| call site       | `tools/http-runner/src/run.rs:492`        | `fill`: puts values into a request; gets the check on `.` and `..`                        | R2, R8  |
| call site       | `tools/http-runner/src/run.rs:544`        | `refuse_foreign`: compares the login's host and port, no longer the host                  | R7      |
| module touched  | `tools/http-runner/src/run.rs:733`        | `MaskJob::run`: hides wrong-charset forms; says when a reply could not be checked in time | R4, R6  |
| module touched  | `tools/http-runner/src/mask.rs:146`       | `Secret::end_at`: reads the reply's spelling instead of trying a list                     | R1, R3  |
| module touched  | `tools/http-runner/src/extract.rs:52`     | `from_json`: a number keeps its own digits                                                | R5      |
| module touched  | `tools/http-runner/src/extract.rs:71`     | `from_xml`: limits before the XML and the path are parsed                                 | R9, R10 |
| module touched  | `tools/http-runner/src/extract.rs:262`    | `xml_credentials`: the same XML limit                                                     | R9      |
| module touched  | `tools/http-runner/src/replies.rs:28`     | `save`: can write over a file of this run                                                 | R6      |
| module touched  | `tools/http-runner/src/parse.rs:43`       | `Origin`: names the key a login is kept under                                             | R7      |
| module touched  | `tools/http-runner/src/login_page.rs:486` | `render`: the sentence on where a typed value is kept                                     | R7      |
| must not change | `tools/http-runner/src/store.rs:13`       | the format of `logins.json`: a name, then its values                                      | R7      |
| must not change | `tools/http-runner/src/mask.rs:209`       | what a mask looks like: `***`, or nines for digits; nothing under four characters         | R1      |
| must not change | `tools/http-runner/src/extract.rs:14`     | the limits of 256 values and 64 KiB per reply                                             | R9      |
| must not change | `tools/http-runner/src/tools.rs:62`       | the two tools and their arguments                                                         | all     |

### Flow

```flow
you     @1,1  You                                             {stage 1}
run     @2,1  run | one named request and what it needs       {key, stage 1}
login   @2,2  Login page | asks per host and port             {stage 1}
store   @3,2  logins.json | same format                       {db, stage 1}
fill    @3,1  Fill a request | refuses . and .. from a reply  {key, stage 2}
api     @4,1  The API                                         {stage 2}
read    @5,1  Read the reply | nesting limits come first      {key, stage 3}
mask    @5,2  Hide secrets | reads any spelling               {key, stage 3}
files   @6,2  http-replies                                    {db, stage 3}
answer  @4,2  Result for the agent                            {stage 3}
you -> run: starts                  {hot, stage 1}
run -> login: login missing         {stage 1}
login -> store: saves               {stage 1}
store -> fill: typed values         {stage 2}
run -> fill                         {hot, stage 2}
fill -> api: sends                  {hot, stage 2}
api -> read: replies                {hot, stage 3}
read -> mask: tokens found          {hot, stage 3}
mask -> files: saves, and rewrites  {new, stage 3}
mask -> answer                      {hot, stage 3}
stage 1: You run a request; a host and port without a login asks you first.
stage 2: Each request is filled in, checked and sent to the host and port of its login.
stage 3: The reply is read within the limits, its secrets are hidden, and earlier files are rewritten when a new secret turns up.
```

### Files

```files
~ tools/http-runner/src/mask.rs  reads the spelling in the reply instead of listing spellings
    ~ Secret  holds the characters, not their spellings
    ~ end_at  compares what is read, over comments and CDATA
    - spellings  replaced by reading
~ tools/http-runner/src/extract.rs  limits before parsing, numbers as written
    ~ from_json  returns a number as the reply wrote it
    ~ json_credentials  the same for the mask
    ~ from_xml  checks the path and the depth first
    ~ xml_credentials  reports a reply that is too deep
    ~ credential_values  withholds a reply that is too deep
~ tools/http-runner/src/run.rs  logins per host and port, the address check, rewriting
    ~ hosts  groups by the login's key
    ~ carries_masked  sees a padded token
    ~ fill  checks path parts that hold a reply value
    ~ refuse_foreign  compares the login's key
    ~ send  hides a new secret in the files saved so far
~ tools/http-runner/src/parse.rs  names the key a login is kept under
    ~ Origin
~ tools/http-runner/src/replies.rs  can write over a file of this run
    ~ save  cleans up when it fails half-way
    + rewrite  replaces a saved exchange
~ tools/http-runner/src/login_page.rs  the page says host and port
~ tools/http-runner/src/store.rs  its comments say what a name is
~ tools/http-runner/Cargo.toml  quick-xml, already used by web-mcp, reads the nesting
~ Cargo.lock  http-runner's list of dependencies
~ tools/http-runner/tests/run.rs  the behaviour through a real run
~ tools/http-runner/tests/mcp.rs  a login page field now names the port
~ tools/http-runner/tests/login_page.rs  the page's sentence on where a value is kept
~ tools/http-runner/tests/common/mod.rs  seeds logins for the test server's port
~ plugins/opt-in/mcp/http-runner/plugin.json  its description says host and port
~ plugins/opt-in/mcp/http-runner/README.md  what is hidden, asked and refused
~ plugins/opt-in/mcp/http-runner/skills/http-runner/SKILL.md  the refusals the agent can meet
~ docs/components/http-runner.md  how the parts work now
~ docs/history.md  the four parked lines are done
~ GLOSSARY.md  a confirmed host is a host and port
```

### Seams

- which login belongs to a request: resolved in `parse.rs` (`Origin`); never seen by `store.rs`, `login_page.rs`, `mask.rs`, `extract.rs`, which only get a name
- how a secret can be written in a reply: resolved in `mask.rs`; never seen by `run.rs`, `extract.rs`, `replies.rs`
- how deep a reply or a path may be: resolved in `extract.rs`; never seen by `run.rs`, which only gets the reason
- when a saved file must be written again: resolved in `run.rs`; `replies.rs` only writes

### Decisions

- **D1** How does the mask know how a reply writes a secret? → It reads what the reply wrote and compares, instead of keeping a longer list of spellings (the user's pick).
- **D2** What happens to logins saved by host name only? → They count for the host's https port 443; every other port asks once (the user's pick).
- **D3** What happens to an XML reply nested deeper than 256 levels that has to be checked for credentials? → It is withheld, with its status and the reason (the user's pick).
- **D4** What happens to a file saved before a secret was known? → It is written again with the secret hidden, or without its content when no time is left (the user's pick).
- **D5** Which mixed-up character sets count? → UTF-8 and Latin-1, in both directions (the user's yes).
- **D6** How is a long or exponent number hidden and passed on? → As the reply wrote it, digit for digit (the user's yes).
- **D7** Which dots in an address are refused? → Only a whole path part that a reply value helped to make; dots written in the file still work (the user's yes).
- **D8** What limits an XPath? → 32 nested brackets and 1,000 characters (the user's yes).
- **D9** Under which name is a login kept? → The host alone for https on port 443, otherwise `host:port`, so `logins.json` keeps its format (my call; it is what makes D2 work without moving anything).
- **D10** Does a second port of the same host count as another host when a reply carries a typed value? → Yes, the request is refused, also when a wrong character set garbled the value (my call; otherwise a reply could carry the login across ports).
- **D11** When are earlier files written again? → As soon as a secret is learned, before the next request goes out, not at the end of the call (my call; a later timeout then leaves no secret behind).
- **D12** What about a page that only looks like deeply nested XML, such as HTML with unclosed tags? → It is not XML, so it is shown as today. A text that is not XML either but holds more than 256 levels of cleanly closed tags, such as two XML documents in a row, is withheld when it must be checked: the depth check can't tell it from a deep reply (my call).
- **D13** May a reply carry the Base64 of a login to another host before that login was sent? → No, it is known from the start of the call when the file and the login page give both its parts (my call; the same gap as D4, named in item 6).
- **D14** What happens to earlier files when the reply that names a secret can't be hidden in time? → They lose their content too, all of them, because nobody can tell which one holds it. This also happens when that reply only came too late to be checked and named nothing new, and it includes files of requests you must not repeat. A request that got no reply at all changes no file. A reply withheld for its size leaves them alone: it would fail the same way in every run, and every run would lose its files (plan review, the supervisor's check).
- **D15** How is the nesting of a reply read before it is parsed? → With quick-xml, which web-mcp already uses, not with a reader of our own (plan review, simpler and correctness).
- **D16** Which sentences still say that a login belongs to a host alone? → The login page, the plugin's description, the README, the component page and two comments; all say host and port (plan review, fit).

- **D17** What about an XML reply whose DOCTYPE carries declarations of its own? → It is read as today. The depth check skips everything before the first element, and ends a DOCTYPE where the parser ends it (my call; replaces the rule not to read such a reply, which would have left a token readable that is hidden today).
- **D18** What about an XPath within the limits that is still slow, such as three nested `//a[…]`? → It stays allowed, and no time limit stops it; the README names it with its scale, since only the `.http` file's own author can write one (the user's pick). Measured, release build: three nested `//a[…]` on 256 nested elements (1.8 KB) about 10 s, four not finished in 60 s; on 12 elements `//*` in five brackets 1.3 s, in six 14.9 s.

## Global Constraints

- Rust 2024, clippy pedantic as in the workspace (`-D warnings`); no `unsafe`, no `println!`. Dependency versions stay in the root `Cargo.toml`; this plan adds only `quick-xml = { workspace = true }` to `tools/http-runner/Cargo.toml`, a crate web-mcp already uses. Never serde_json's `arbitrary_precision`: Cargo would switch it on for web-mcp and ado-mcp too.
- Stack skill: `rust-skills:rust-best-practices`.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- A value under four characters is never masked; a mask is `***`, or nines for a value of digits only.
- An error text never holds a secret, and never repeats a path that was refused for its length.
- which login belongs to a request: resolved in `parse.rs` (`Origin`); never seen by `store.rs`, `login_page.rs`, `mask.rs`, `extract.rs`, which only get a name
- how a secret can be written in a reply: resolved in `mask.rs`; never seen by `run.rs`, `extract.rs`, `replies.rs`
- how deep a reply or a path may be: resolved in `extract.rs`; never seen by `run.rs`, which only gets the reason
- when a saved file must be written again: resolved in `run.rs`; `replies.rs` only writes
- `docs/history.md` rows and the README are English in plain words; the README's lines wrap at 120.
- Run cargo inside `nix develop`, started from the repository root. Format only the files you changed: `treefmt <files>`. A commit message is one sentence without co-author lines; stage by name.
- Build the tasks in number order: most of them change `tests/run.rs`.
- In tests a line `rig.run(...)` stands for a run through `tests/common/mod.rs`; `says`, `never` and `absent_from_saved` are the helpers at the top of `tests/run.rs`.

## Test seams

- `Masker::add`, `Masker::apply` (`mask.rs`): catches a spelling that is not hidden or too much being hidden; misses what `run` feeds it.
- `from_body`, `credential_values` (`extract.rs`): catches wrong values, missing limits and crashes on a small stack; misses whether the reply is then withheld.
- `run::run` against the fake API (`tests/run.rs`, through `Rig`): catches what is sent, returned, saved and asked; misses the tool layer and stderr.
- the `http-runner` binary over stdio (`tests/mcp.rs`): catches the login page's field names end to end; misses internals.

## Review Focus

- A secret inside a CDATA section: the saved XML must still be well formed, with its `<![CDATA[` and `]]>` in pairs (Task 1).
- A reply full of `<!--` that never ends: masking must not search to the end again at every place, and neither for a long row of comments (Task 1).
- A reply that names a new secret but takes too long to hide: an earlier file must not keep that secret (Task 7).
- An HTML page with hundreds of unclosed `<br>`: shown, not withheld (Task 2).
- A long base64 run saved in its own `.b64` file: a secret learned later must go from there too (Task 7).

### Task 1: Read a secret's spelling from the reply

**Does:** Hides a secret however the reply writes its characters, also when an XML comment or CDATA section splits it.
**Delivers:** R1, R3
**Depends on:** none
**Adds:** nothing new
**Size:** ~250

**Files:**

- Modify: `tools/http-runner/src/mask.rs`

**Interfaces:**

- Consumes: nothing
- Produces: `Masker::add`, `apply`, `apply_until`, `holds`, `add_basic` keep their signatures.

- [ ] **Step 1: Measure today's time.** Write a throwaway `tools/http-runner/examples/zz_time.rs` that masks 1.1 MB of JSON lines (`{"name":"tok-<i> t","v":"%74ok&amp;&#116;~<i>"},` for `i` in `0..25000`) against 256 values `tok-<i:04>-abcdefgh~ijkl`, three times, and prints the best. The text holds the values' first character plain and in two other spellings, so the new comparing is timed too. Run `cargo run --release --locked -p http-runner --example zz_time` and note the time (10 to 20 s a round on this machine).

- [ ] **Step 2: Write the failing tests** in `mask.rs`'s `mod tests`:

```rust
#[test]
fn ordinary_characters_are_masked_in_every_encoding() {
    for form in [
        "a%7Eb%27cd", "a%7eb'cd", "%61~b'cd", "a~b&#039;cd", "a~b&#0000039;cd", "a~b&#x0027;cd", "a~b&#X27;cd", "\\u0061~b'cd",
    ] {
        assert_eq!(masked(&["a~b'cd"], &format!("<{form}>")), "<***>", "{form}");
    }
    assert_eq!(masked(&["1234"], "x%31%32%33%34y"), "x9999y");
    for form in ["caf%C3%A9-key", "caf%E9-key", "caf%e9-key"] {
        assert_eq!(masked(&["café-key"], form), "***", "{form}");
    }
}

#[test]
fn a_value_split_by_markup_is_masked() {
    for (text, want) in [
        ("<t>1234<!--x-->abcd</t>", "<t>***</t>"),
        ("<t>12<!--x--><!--y-->34abcd</t>", "<t>***</t>"),
        ("<t>1234<?p q?>abcd</t>", "<t>***</t>"),
        ("<t><![CDATA[1234abcd]]></t>", "<t><![CDATA[***]]></t>"),
        ("<t>1234<![CDATA[abcd]]></t>", "<t>***<![CDATA[]]></t>"),
        ("<t><![CDATA[1234]]>abcd</t>", "<t><![CDATA[***]]></t>"),
        ("<t>12<![CDATA[34]]>abcd</t>", "<t>***</t>"),
        ("<t><![CDATA[12]]>34<![CDATA[abcd]]></t>", "<t><![CDATA[***]]><![CDATA[]]></t>"),
        ("<t>1234<!-- ]]> -->abcd</t>", "<t>***</t>"),
    ] {
        assert_eq!(masked(&["1234abcd"], text), want, "{text}");
    }
    assert_eq!(masked(&["12345678"], "<t>1234<!--x-->5678</t>"), "<t>99999999</t>");
}

#[test]
fn hostile_markup_does_not_slow_masking() {
    let open = "a<!--".repeat(200_000);
    let row = format!("{open}-->{}", "<!---->".repeat(200_000));
    for text in [open, row] {
        let until = Instant::now() + std::time::Duration::from_secs(10);
        assert_eq!(masked_until(&["abcd"], &text, until).as_deref(), Some(text.as_str()));
    }
}
```

`masked_until` is `masked` with `apply_until`. Every test already in the file stays as it is.

- [ ] **Step 3: Run them to see them fail:** `cargo nextest run -p http-runner mask::` → the first two fail on their first form.

- [ ] **Step 4: Implement.** `Secret.chars` becomes `Vec<char>`; `spellings` and `json_short_escape` go. New private pieces, all in `mask.rs`:
  - `fn readings(text: &str, at: usize, out: &mut Vec<(char, usize)>)`: clears `out` and fills it with every character the text can mean at byte `at`, each with the byte where its spelling ends: the character itself; a space for `+`; the five names in `XML`; `&#` + digits + `;` and `&#x` or `&#X` + hex digits + `;`, any number of leading zeros skipped, a value over `0x10FFFF` ignored; JSON's `\" \\ \/ \n \r \t \b \f` and `\uXXXX`, a surrogate pair read as one character; `%XX` for the one to four bytes of one UTF-8 character, and a single `%XX` from `%A0` up also for the Latin-1 character with that number. Hex digits in either case.
  - Between two characters of a value (never before its first or after its last) `end_at` also continues after the whole row of `<!--…-->`, `<?…?>`, `<![CDATA[` and `]]>` that starts there.
  - A walk-wide `Gaps` answers where such a row ends. It remembers the end for every mark of a row it has read, and for `-->` and `?>` the last search as `(from, Option<found>)`, so nothing is read again from another start: `hostile_markup_does_not_slow_masking` proves both.
  - After a match, the mask is followed by `]]>` when the first CDATA mark skipped as a gap is a `]]>`, then by `<![CDATA[` when the last one is a `<![CDATA[`; a mark inside a comment or an instruction doesn't count. Comments and instructions inside the match are dropped, since they may repeat the secret.
  - `walk` reads the position once, skips every secret whose first character is not among the readings, and looks at the clock at every 16th step and at each `&` and `<`.
  - The rule for digit-only values (`inside_number`, `ends_with_escape`) stays as it is.

- [ ] **Step 5: Run the crate's tests:** `cargo nextest run -p http-runner` → all pass, `reply_whose_masking_cannot_finish_in_the_deadline_is_withheld` included.

- [ ] **Step 6: Measure again** with Step 1's program, on the same machine. The time must not be higher than in Step 1. Name both numbers in the task's report, then delete `tools/http-runner/examples/`.

- [ ] **Step 7: Lint, format, commit:** `cargo clippy -p http-runner --all-targets --locked -- -D warnings`, `treefmt tools/http-runner/src/mask.rs`, then `git add -- tools/http-runner/src/mask.rs` and commit "fix: hide a secret however a reply encodes or splits it".

### Task 2: Limits on nested XML and on an XPath

**Does:** Refuses an XML reply or an XPath that is nested too deeply before a library reads it, so neither can block or crash the server.
**Delivers:** R9, R10
**Depends on:** none
**Adds:** the dependency `quick-xml` for http-runner (already in the workspace)
**Size:** ~190

**Files:**

- Modify: `tools/http-runner/Cargo.toml`
- Modify: `Cargo.lock`
- Modify: `tools/http-runner/src/extract.rs`
- Test: `tools/http-runner/tests/run.rs`

**Interfaces:**

- Consumes: nothing
- Produces: `from_body` and `credential_values` keep their signatures. `credential_values` returns `Err("this reply nests its tags deeper than 256 levels, so it cannot be checked for credentials.")` for such a body.

- [ ] **Step 1: Write the failing tests** in `extract.rs`:

```rust
#[test]
fn xpath_nested_or_long_past_the_limit_is_refused_without_aborting() {
    let nest = |open: &str, close: &str, n| format!("//a{}a{}", open.repeat(n), close.repeat(n));
    for path in [nest("[", "]", 20_000), format!("{}//a{}", "(".repeat(20_000), ")".repeat(20_000)), format!("//a{}", "|//a".repeat(20_000)), format!("{}1", "-".repeat(20_000))] {
        let err = on_a_small_stack("<a>x</a>".into(), path).unwrap_err();
        assert!(err.contains("1000 characters") && err.len() < 300, "{err}");
    }
    for path in [format!("{}//a{}", "(".repeat(33), ")".repeat(33)), format!("//a{}{}", "[a".repeat(33), "]".repeat(33))] {
        let err = on_a_small_stack("<a>x</a>".into(), path).unwrap_err();
        assert!(err.contains("32 levels"), "{err}");
    }
}

#[test]
fn xpath_at_the_limits_is_read() {
    let path = format!("{}//a{}", "(".repeat(32), ")".repeat(32));
    assert_eq!(on_a_small_stack("<a>x</a>".into(), path), Ok("x".into()));
    let quoted = format!("//a[@b='{}']", "(".repeat(40));
    assert_eq!(from_body(&format!("<a b='{}'>x</a>", "(".repeat(40)), &quoted), Ok("x".into()));
    let longest = format!("//a[@b='{}']", "b".repeat(1000 - 10));
    assert!(from_body("<a/>", &longest).unwrap_err().contains("matches nothing"));
    // Both limits at once need the most stack; the result is a number, so it is refused, but only after it was evaluated.
    let worst = format!("{}{}1{}", "(".repeat(32), "-".repeat(1000 - 65), ")".repeat(32));
    assert!(on_a_small_stack("<a>x</a>".into(), worst).unwrap_err().contains("computed result"));
}

#[test]
fn brackets_side_by_side_are_not_nested() {
    let steps = "/*[local-name()='a']".repeat(17);
    let body = format!("{}x{}", "<a>".repeat(17), "</a>".repeat(17));
    assert_eq!(from_body(&body, &steps), Ok("x".into()));
    assert_eq!(from_body("<a>x</a>", &format!("//a{}", "[1]".repeat(40))), Ok("x".into()));
}

#[test]
fn deep_xml_is_refused_before_it_is_parsed() {
    let started = std::time::Instant::now();
    assert!(on_a_small_stack(nested(40_000), "/a".into()).unwrap_err().contains("256"));
    assert!(credential_values(&[], &nested(40_000)).unwrap_err().contains("256"));
    assert_eq!(credentials(&"<a>".repeat(40_000)), NONE);
    assert!(started.elapsed() < std::time::Duration::from_secs(3));
}

#[test]
fn what_only_looks_deep_is_not_withheld() {
    let html = format!("<html><body>{}</body></html>", "<br>".repeat(400));
    let wide = format!("<r>{}<token>TOK1</token></r>", "<a/>".repeat(400));
    let hidden = format!("<r><!--{0}--><![CDATA[{0}]]><?p {0}?><a b=\"{1}\"/><token>TOK1</token></r>", "<a>".repeat(400), ">".repeat(9));
    assert_eq!(credentials(&html), NONE);
    assert_eq!(credentials(&wide), ["TOK1"]);
    assert_eq!(credentials(&hidden), ["TOK1"]);
}

/// quick-xml ends a DOCTYPE at another place than sxd, so `after_prolog` ends it.
#[test]
fn a_doctype_is_skipped_where_the_parser_ends_it() {
    let started = std::time::Instant::now();
    for doctype in ["<!DOCTYPE a [<]>", "<!DOCTYPE a [<!ENTITY x \"y\">]>", "<!DOCTYPE a []>", "<!DOCTYPE a SYSTEM \">\" [<]>", "<!DOCTYPE a SYSTEM '\"' [<]>",
        "<!--<!DOCTYPE a>--><!DOCTYPE a [<]>", "<?p <!DOCTYPE a>?><!DOCTYPE a [<]>", "<!DOCTYPE a><!DOCTYPE a [<]>", "<!--<!DOCTYPE '--><!DOCTYPE a [<]>", "<!DOCTYPE a [><b]>", "<!DOCTYPE a [']>"] {
        let body = |levels| format!("<?xml version=\"1.0\"?>{doctype}{}<token>TOK1</token>{}", "<a>".repeat(levels), "</a>".repeat(levels));
        assert_eq!(credentials(&body(2)), ["TOK1"], "{doctype}");
        assert_eq!(from_body(&body(2), "//token"), Ok("TOK1".into()), "{doctype}");
        assert!(credential_values(&[], &body(40_000)).unwrap_err().contains("256"), "{doctype}");
        assert!(from_body(&body(40_000), "//token").unwrap_err().contains("256"), "{doctype}");
    }
    assert_eq!(credentials("<a><!--<!DOCTYPE a [--><![CDATA[<!DOCTYPE a [<]>]]><token>TOK1</token></a>"), ["TOK1"]);
    assert_eq!(credentials("<!DOCTYPE html><html><body>[<br></body></html>"), NONE);
    // A comment may begin with `>`; its end is searched after `<!--`.
    assert_eq!(credentials(&format!("<?xml version=\"1.0\"?><!-->{}--><r><token>TOK1</token></r>", "<a>".repeat(300))), ["TOK1"]);
    // Two documents in a row are not XML, but too deep to be shown unchecked.
    assert!(credential_values(&[], &format!("<r/>{}", nested(300))).unwrap_err().contains("256"));
    // A wrong end of a DOCTYPE shows only here: the check after the parse gives the same answers, in 15 seconds and more.
    assert!(started.elapsed() < std::time::Duration::from_secs(10));
}

/// A deep reply sxd would read must never count as broken: it would be shown unchecked.
#[test]
fn deep_xml_the_parser_reads_is_never_called_broken() {
    for inner in [
        "<t>x</t >", "<t\n>x</t>", "<t b='\"' c=\"'\">x</t>", "<t>a>b\"c'd</t>", "<t>x<!--->y--></t>", "<t b='>'>x</t>",
        "<t/>", "<t b='1' />", "<t><![CDATA[a]]]]></t>", "<t><?p <b> ?></t>", "<n:t xmlns:n='u'>x</n:t>",
    ] {
        for (before, after) in [("", ""), (" \n", ""), ("<?xml version=\"1.0\"?>\n", ""), ("", "<!--c-->\n")] {
            let deep = |n| format!("{before}{}{inner}{}{after}", "<a>".repeat(n), "</a>".repeat(n));
            assert!(sxd_document::parser::parse(&deep(2)).is_ok(), "{inner}");
            assert!(credential_values(&[], &deep(256)).is_err(), "{inner}");
        }
    }
}
```

`on_a_small_stack` takes its path as a `String` from now on. `xml_at_the_nesting_limit_is_read` and `xml_nested_past_the_limit_is_refused_without_aborting` stay as they are but for `.into()` on the path of their three calls. In `tests/run.rs`: `deep_xml_reply_is_withheld_only_when_it_must_be_checked` answers `reply("201 Created", &[("X-Marker", "head-marker")], ..)` with `body-marker` inside 300 levels of `<a>`: with `TYPED_LOGIN` the run ends in `assert_withheld(&rig, &result, "body-marker")`; with `LOGIN_ONLY` and `LOCAL` it `says` `body-marker`.

- [ ] **Step 2: Run them:** `cargo nextest run -p http-runner deep_xml xpath_ what_only_looks brackets_side doctype_is`. These fail: `deep_xml_is_refused…` (it takes about 30 s today), `deep_xml_the_parser_reads…`, `deep_xml_reply_is_withheld…`, `xpath_nested_or_long…` (by its first assertion, not by an abort) and `a_doctype_is_skipped…`. The other three pass already: they guard what must stay.

- [ ] **Step 3: Implement** in `extract.rs`:
  - `const MAX_PATH_CHARS: usize = 1000; const MAX_PATH_DEPTH: usize = 32;` and `fn over_path_limit(path: &str) -> Option<String>`, called first in `from_xml`. It measures how deep `(` and `[` are nested outside quotes (up at an opening bracket, down at a closing one), never how many there are, with the quote handling of `computing_call`. Texts: `the XPath is {n} characters long, but a reference may have at most 1000 characters` and `the XPath nests brackets deeper than 32 levels`.
  - `enum Nesting { Fine, TooDeep, DeepButBroken }` and `fn nesting(body: &str) -> Nesting`, on `quick_xml::Reader::from_str(after_prolog(body))` with its default checks: count `Start`, `End` and `Empty` (an empty element is one level deeper). Never past `MAX_DEPTH`: `Fine`, also after an error, and the parser decides as today. Past it: `TooDeep` when the text ends with every element closed, `DeepButBroken` after an error or with an element still open. Where the two read a text differently, quick-xml is the laxer one, so the reply is withheld rather than shown, except in a DOCTYPE, which the two end at different places.
  - So `fn after_prolog(body: &str) -> &str` cuts off what stands before the first element, the way sxd reads it: white space, `<!--` to the first `-->` after these four characters, `<?` to the first `?>` after these two, and `<!DOCTYPE` to the first `>` outside quotes, where a `[` outside quotes first skips to the next `]` whatever stands between. A quote ends only at the character that opened it. It repeats until something else comes, and gives an empty text when one of these never ends (sxd refuses that too). (Checked on 2026-12-26 at the locked versions, release build: of 26.7 million generated texts, sxd read 14 million; all 6.4 million deep ones were found and no flat one was called deep. 40,000 levels take 4 ms, 32 MB of flat XML 0.5 s.)
  - `from_xml`: `TooDeep` gives today's text on 256 levels, `DeepButBroken` gives `the reply is not valid XML`. `xml_credentials` returns `Result<(), String>`: `TooDeep` is the error above, `DeepButBroken` finds nothing. It returns the same error when `too_deep` is true after the parse.
  - `too_deep` after the parse stays: evaluating a deeper document would abort the process, so it is the backstop if the two readers ever disagree.

- [ ] **Step 4: Run:** `cargo nextest run -p http-runner` → all pass. The stack these limits need was measured on Linux only (1.25 MiB of 2 in a debug build). If `xpath_at_the_limits_is_read` aborts in CI on Windows, don't lower the limits or drop the test: they are D8, so ask the user.

- [ ] **Step 5: Lint, format, commit** the four files: "fix: limit nested XML and XPath before they are parsed".

### Task 3: Numbers as the reply writes them

**Does:** Hides a long or exponent number, and passes it to the next request, with exactly the digits the reply had.
**Delivers:** R5
**Depends on:** Task 2
**Adds:** nothing new
**Size:** ~85

**Files:**

- Modify: `tools/http-runner/src/extract.rs`
- Test: `tools/http-runner/tests/run.rs`

**Interfaces:**

- Consumes: nothing
- Produces: nothing new; `from_body` and `credential_values` return a number's own text.

- [ ] **Step 1: Write the failing tests.** In `extract.rs`:

```rust
#[test]
fn numbers_keep_the_text_the_reply_wrote() {
    for number in ["18446744073709551616", "1.5e10", "12345.10", "-0", "12345", "-12345"] {
        let body = format!(r#" {{"x":[1,{{"token": {number} }}], "a\"b":0.10}} "#);
        assert_eq!(from_body(&body, "$.x[1].token"), Ok(number.into()));
        assert_eq!(from_body(&body, r#"$['a"b']"#), Ok("0.10".into()));
        if number.len() >= 4 {
            assert_eq!(credentials(&body), [number]);
        }
    }
}
```

Also in `extract.rs`, `numbers_in_a_nested_reply_are_read_in_linear_time`: 120 nested arrays around 400,000 times `1.25,` and one `{"token":1.5e10}` give `["1.5e10"]` in under 5 s in a debug build; and `{"token":"abcd-secret","x":1e999}` gives `["abcd-secret"]`.

In `tests/run.rs`, `long_number_token_is_hidden_and_sent_as_written`: the login answers `{"token":18446744073709551616}`, `use` sends `X-T: {{login.response.body.$.token}}`; the second request's `x-t` is `18446744073709551616`, and neither the result nor a saved file holds it or `18446744073709552`.

- [ ] **Step 2: Run them to see them fail:** `cargo nextest run -p http-runner numbers_keep long_number` → `1.8446744073709552e+19`.

- [ ] **Step 3: Implement** `fn quote_numbers(body: &str) -> String`: one pass that copies the text and puts quotes around every number outside a string (a run of digits and `+-.eE` that starts with a digit or `-`), following `\\` in strings. `credential_values` parses `quote_numbers(body)` in place of `body`, so `json_credentials` finds every number as a string and its `Number` arm goes. `from_json` queries `body` as today; when the first match is a number, it runs the same path on the quoted copy and returns that string. A path has no filter by then, so the changed type can't change what it selects. An object or a list passed on whole stays as it is. So that its shortened numbers stay hidden, `within_limits` adds, after the limit check, the text serde_json writes for each value that is a JSON number and differs (`12345.1` for `12345.10`); `credential_values` still returns only the reply's own text (the user's decision of 2026-12-31, flow.md, Deviations). (Checked on 2026-12-26 at the locked versions: 30 MB nested 120 deep are quoted in 0.2 s and parsed in 0.7 s, release build.)

- [ ] **Step 4: Run:** `cargo nextest run -p http-runner` → all pass.

- [ ] **Step 5: Lint, format, commit** both files: "fix: hide and pass on a number exactly as the reply wrote it".

### Task 4: Padded tokens and a wrong character set

**Does:** Recognises a token that an XML reply padded with spaces, and hides a secret that a wrong character set turned into odd letters.
**Delivers:** R2, R4
**Depends on:** Task 1, Task 3
**Adds:** `Masker::misread_forms(&self, read_as: &[&'static Encoding]) -> Vec<String>`, `Masker::with_misread(&self, read_as: &[&'static Encoding]) -> Masker`
**Size:** ~175

**Files:**

- Modify: `tools/http-runner/src/mask.rs`
- Modify: `tools/http-runner/src/run.rs`
- Test: `tools/http-runner/tests/run.rs`

**Interfaces:**

- Consumes: `Masker` from Task 1
- Produces: `masked_exchange` hides the misread forms by itself, for every caller. It takes the run's `read_as`.

- [ ] **Step 1: Write the failing tests** in `tests/run.rs`:
  - `padded_xml_token_in_an_address_gets_its_reply_checked`: login (typed key) answers `<r><authToken>\n  pad-tok-1\n</authToken></r>`; `use` is `GET http://localhost:PORT/use/{{login.response.body.//authToken}}` and answers `{"token":"next-tok-2"}`. The carrier saw `/use/%0A%20%20pad-tok-1%0A`; `next-tok-2` and `pad-tok-1` are in neither the result nor a saved file.
  - `secret_in_a_reply_with_the_wrong_charset_is_masked`: typed key `café-key-1`. Three replies echo it: UTF-8 bytes with `text/plain; charset=ISO-8859-1`; Latin-1 bytes (`caf\xE9-key-1`) with `text/plain; charset=utf-8`; Latin-1 bytes with no content type. The last one is built by hand as bytes, because `reply_bytes` writes headers as UTF-8, and also has the header `X-Echo: caf\xE9-key-1`. For each: the result `says` `***`, and `-key-1` is in neither the result nor a saved file.
  - `misread_login_is_not_carried_to_another_host`: the login on `localhost` answers `{"echo":"café-key-1"}`, the typed key, as UTF-8 bytes under `application/json; charset=ISO-8859-1`; `steal` posts that value to `127.0.0.1`, which is confirmed. `steal` is not sent.
  - `misread_login_sent_on_to_the_same_host_is_masked`: the same login reply; `use` is `GET http://localhost:PORT/use/{{login.response.body.$.echo}}` and answers in UTF-8 `{"path":"<its own path>","token":"next-tok-3"}`. `-key-1` and `next-tok-3` are in neither the result nor a saved file. The same once more with `use` as a POST with the body `{"a":"<the value>","token":"next-tok-3"}`, which answers that body, again as UTF-8 bytes under `charset=ISO-8859-1`; and with the typed key `clé-key-à`, where `-key-` and `next-tok-3` must be gone.
  - `login_misread_twice_is_not_carried_to_another_host`: as above, but `use` is a POST with the value as its body and answers that body as `{"echo":"<body>"}` (an echo of the raw path would stay percent-encoded and test nothing), again as UTF-8 bytes under `charset=ISO-8859-1`; `steal` posts that second value to `127.0.0.1`, which is confirmed, and is not sent. Once more with a login reply `{"echo":"Bearer café-key-1"}`.
  - `padded_misread_token_gets_its_reply_checked`: the login (typed key `typed-ascii`) answers `<r><token>tok-key-à</token></r>` as UTF-8 bytes under `application/xml; charset=ISO-8859-1`; `use` posts it and answers `<r><token>next-tok-5</token></r>`. `-key-` and `next-tok-5` are in neither the result nor a saved file. Once more with the token on a line of its own.
  - `padded_digits_joined_to_a_digit_are_masked_as_one_run`: login (typed key) answers `<r><token>12345678\n</token></r>`; `use` is `GET http://localhost:PORT/use/99{{login.response.body.//token}}` and echoes its path. `9912345678` is in neither the result nor a saved file. Once more with the token on a line of its own after two spaces, `/use/{{login.response.body.//token}}7`, and a reply that holds the decoded path: `12345678` is gone.

- [ ] **Step 2: Run them to see them fail:** `cargo nextest run -p http-runner padded_ wrong_charset misread`.

- [ ] **Step 3: Implement.**
  - `fill`, once `refuse_foreign` let a reply value pass, adds to `self.masker` every one of `self.masker.misread_forms(&self.read_as)` that the value contains. Those that are misread from a value typed for this host (a masker of `typed.values` under this host's key gives them) also go into `typed.values` under that key. So a misread login that is sent on counts as a value of its own, and a second misreading of it is hidden and refused for other hosts too.
  - `fn held<'v>(masker: &Masker, value: &'v str) -> Option<&'v str>` gives the first of these that the masker holds: the value as it is, without spaces, tabs and line breaks at its ends, and `value.trim()`. (`trim` also cuts a no-break space, and a misread `à` ends in one.) `fill` and `carries_masked` both ask it; `fill` runs first. The digit span is that of the held text inside the escaped value. `digit_run` does not go left when the text before the span ends in an escape (`ends_with_escape`, made `pub(crate)`): in `%20` + `12345678` the `20` is a space, not part of the number.
  - `Masker::misread_forms(&self, read_as)`: for each value with a non-ASCII character, each of `UTF_8` and `WINDOWS_1252` as the sender and each encoding in `read_as`, what `read_as.decode_without_bom_handling(&sender.encode(value).0).0` gives. A sender that can't write the value (`encode`'s third result) is skipped. `with_misread` is a copy of the masker that also holds these forms.
  - `decode` is split: `fn charset(headers) -> &'static Encoding` finds the encoding, `decode` uses it. The run keeps `read_as: Vec<&'static Encoding>`, which starts as `[UTF_8]`, because headers are always read as UTF-8, and gets each reply's `charset` once. `masked_exchange` and `refuse_foreign` compare with `with_misread(&read_as)`. So a login misread in one reply is still known when a later request carries it or a later reply, in another character set, repeats it. The masker the run keeps gets a misread form only when `fill` sends one, so it doesn't grow with every reply.
  - Why not decode the reply better instead: a reply that mixes both encodings, or has one broken byte, would then be read wrongly as a whole, and a secret that is hidden today could be read.

- [ ] **Step 4: Run:** `cargo nextest run -p http-runner` → all pass, `latin1_reply_is_decoded_by_its_charset` included.

- [ ] **Step 5: Lint, format, commit** the three files: "fix: recognise padded tokens and secrets read in the wrong character set".

### Task 5: No `.` or `..` from a reply in an address

**Does:** Refuses to send a request when a value from a reply would turn part of its address into `.` or `..`.
**Delivers:** R8
**Depends on:** Task 4
**Adds:** nothing new
**Size:** ~75

**Files:**

- Modify: `tools/http-runner/src/run.rs`
- Test: `tools/http-runner/tests/run.rs`

**Interfaces:**

- Consumes: nothing
- Produces: nothing new

- [ ] **Step 1: Write the failing test** `dot_segment_made_by_a_reply_value_is_not_sent` in `tests/run.rs`: the login answers `{"one":".","two":"..","none":"","v":"v1.2"}`. With `V` for `{{login.response.body.$.<name>}}`:
  - refused, with `was not sent`, `` `login` `` and `another page` in the result and only `/login` at the carrier: `/a/V(two)/b`, `/a/V(one)`, `/a/.V(one)/b`, `/a/V(one)%2E/b`, `/a/V(one)V(one)?x=1`, `/a\V(two)\b`, `/a/x/.V(none)`, `/a/x/V(none)../b`, `/a/.<TAB>V(one)/b`, `/a/V(one)%2<TAB>E/b`, and `/a/x/V(two)` followed by the character U+001F.
  - sent: `/a/V(v)/b` as `/a/v1.2/b`, `/a/x?up=V(two)` as `/a/x?up=..`, `/a/../b/V(v)` as `/b/v1.2` (the file's own dots work as today), `/a/x.V(one)` as `/a/x..`, `/a/xV(none)/b` as `/a/x/b`, `/a/. V(one)/b` as `/a/.%20./b`.

- [ ] **Step 2: Run it to see it fail:** `cargo nextest run -p http-runner dot_segment`.

- [ ] **Step 3: Implement** in `Sending::fill`: with `Place::Url`, remember the span each `Part::Reply` value takes in `out` and its request's name. At the end, cut `out` at the first `?` or `#`, split it at `/` and `\` (the URL standard reads both as a separator), and refuse when such a span lies in a segment, an empty span or one at its very edge included, and the segment is `.` or `..` after these steps in this order: leave out tabs and line breaks; in the last segment, when no `?` or `#` follows, also cut every character up to U+0020 off its end (the URL parser does both); then make it lower case, then read `%2e` as `.`. Text: ``a value from `{from}` would make a part of the address `.` or `..`, which calls another page``.

- [ ] **Step 4: Run:** `cargo nextest run -p http-runner` → all pass.

- [ ] **Step 5: Lint, format, commit** both files: "fix: refuse a reply value that turns part of an address into a dot segment".

### Task 6: A login per host and port

**Does:** Asks for, keeps and sends a login per host and port, and keeps the old logins valid for the normal https port.
**Delivers:** R7
**Depends on:** Task 5
**Adds:** `Origin::login_key(&self) -> String`
**Size:** ~280

**Files:**

- Modify: `tools/http-runner/src/parse.rs`
- Modify: `tools/http-runner/src/run.rs`
- Modify: `tools/http-runner/src/login_page.rs`
- Modify: `tools/http-runner/src/store.rs`
- Modify: `tools/http-runner/tests/common/mod.rs`
- Test: `tools/http-runner/tests/run.rs`
- Test: `tools/http-runner/tests/mcp.rs`
- Test: `tools/http-runner/tests/login_page.rs`

**Interfaces:**

- Consumes: nothing
- Produces: `Typed.values` and `Typed.secrets` keyed by `login_key()`; `add_basic_login` (Step 5) for the Basic header's Base64.

- [ ] **Step 1: Teach the tests the port.** `rig_with` starts the carrier before it seeds the store and seeds each name as `<name>:<carrier port>`. `Mcp::start` seeds names as given; its callers that need a confirmed host pass `localhost:<port>`, and `type_login` takes `Vec<(String, String)>`. Tests that post a field or ask the store use a helper `Rig::login_key(&self, host: &str) -> String` (`localhost:<port>`), so a field is `format!("{}/KEY", rig.login_key("localhost"))`. `saved_path_survives_…` and `transport_error_…` send to a closed port: they save that port's login through `rig.store` first. The handler in `value_saved_mid_run_is_not_sent` saves under `s.host()`, which already is `localhost:<port>`; without that the test would pass without testing anything. No assertion on behaviour changes.

- [ ] **Step 2: Write the failing tests.** In `parse.rs`, `login_key_names_the_port_unless_it_is_443`: `https://h/` and `https://h:443/` → `h`; `https://h:8443/` → `h:8443`; `http://localhost/` → `localhost:80`; `http://localhost:443/` → `localhost:443`. In `tests/run.rs`:
  - `another_port_of_a_confirmed_host_asks_first`: seeded `KEY` for `localhost`; a second `Carrier` on its own port; a request with `{{$dotenv KEY}}` to that port with a 400 ms deadline → `CALL_AGAIN`, `localhost:<second port>` in the result, no connection to the second carrier.
  - `a_login_saved_by_host_name_is_not_used_for_another_port`: `rig.store.save("localhost", KEY)` with nothing else seeded; a request to `localhost:PORT` asks, and nothing is sent.
  - `reply_value_typed_for_another_port_is_not_sent`: login on `localhost:PORT` echoes the typed key; `use` posts it to the second carrier, confirmed without values → `was not sent`, no connection to the second carrier.
  - `basic_login_is_known_before_it_is_sent`: chain `first` (`127.0.0.1:PORT`, no secret, answers the Base64 of `basic-user-1:basic-pass-1`), then `leak` posts that value to `127.0.0.1:PORT`, then `last` on `localhost:PORT` with that Basic login and a reference to `leak`. `leak` is not sent, and the Base64 is in neither the result nor a saved file.

  - In `tests/login_page.rs`, `page_says_a_value_is_kept_for_its_host_and_port`: the page holds `kept for its host and port only`, and for a host without values `requests to this host and port`.

  - `basic_login_with_a_reply_value_is_hidden_and_kept_to_its_host`: `login` answers `{"user":"basic-user-2"}`; `use` on `localhost:PORT` has the Basic login `{{login.response.body.$.user}}` and the typed key, and answers `{"echo":"<its Base64>"}`; `steal` posts that value to `127.0.0.1:PORT`, which is confirmed. `steal` is not sent, and the Base64 is in neither the result nor a saved file.

- [ ] **Step 3: Run them to see them fail:** the crate's tests don't compile until Step 4 adds `login_key`; that build error is the red here, and the run tests turn green in Step 5. `cargo nextest run -p http-runner login_key page_says another_port saved_by_host_name basic_login_`.

- [ ] **Step 4: Implement `login_key`** in `parse.rs`: the port, or 443 for https and 80 for http when it is `None`; the host alone for https on 443, else `host:port`. Its doc comment says why: a login saved before ports counted is one for port 443.

- [ ] **Step 5: Use it** in `run.rs` for every key that was `origin.host`: `hosts`, `fill`, `outgoing`, `refuse_foreign`. The https check in `go` and the URL keep `origin.host`. `refuse_foreign`'s text says `for another host or port` and names the key. `add_basic_login(masker: &mut Masker, typed: &mut Typed, key: String, user: &str, password: &str) -> String` adds the login to the mask and its Base64 to `typed.values`, and returns the Base64. `go` calls it before sending for every Basic login of the chain whose two texts hold only literals and typed values; `outgoing` calls it for each one as it is sent. The `// shortcut:` comment in `outgoing` goes. The login page's sentence becomes "A value you type is kept for its host and port only.", and the one for a host without values "Nothing to type. This only allows requests to this host and port."; in `store.rs` the comments on the file, on `Logins` and on `get` say that a name is `Origin::login_key`, a host or `host:port`. Its code doesn't change.

- [ ] **Step 6: Run:** `cargo nextest run -p http-runner` → all pass.

- [ ] **Step 7: Lint, format, commit** the eight files: "fix: ask for and keep a login per host and port".

### Task 7: Hide a new secret in the files already saved

**Does:** When a run learns a secret late, removes it from the files that run saved earlier.
**Delivers:** R6
**Depends on:** Task 6
**Adds:** `replies::rewrite(path: &Path, exchange: &Exchange) -> Result<(), String>`, `Masker::value_count(&self) -> usize`
**Size:** ~290

**Files:**

- Modify: `tools/http-runner/src/replies.rs`
- Modify: `tools/http-runner/src/run.rs`
- Modify: `tools/http-runner/src/mask.rs`
- Test: `tools/http-runner/tests/run.rs`

**Interfaces:**

- Consumes: `masked_exchange` from Task 4
- Produces: nothing for later tasks

- [ ] **Step 1: Write the failing tests** in `tests/run.rs`. In each, `a` runs first and `b` references a harmless value of it in its address, never in a header, which would mask it.
  - `secret_learned_while_filling_is_removed_from_an_earlier_file`: typed `ACCT` = `3333333333`, digits only. `a` sends no secret and answers `{"id":"seen","echo":"33333333330101","long":"<QUJD × 2000>33333333330101"}`; `b` sends `X-Acct: {{$dotenv ACCT}}0101`. No file, `.b64` included, holds `33333333330101`; `a`'s file still holds `seen`; exactly one `.b64` file is left.
  - `secret_learned_from_a_later_reply_is_removed_from_an_earlier_file`: `a` answers `{"id":"seen","note":"late-tok-1"}`, `b` carries the typed key and answers `{"token":"late-tok-1"}`.
  - `earlier_file_loses_its_content_when_there_is_no_time`: 3 s deadline; `a` answers `id` with `seen` (the value `b` refers to), `marker` with `body-marker`, and 256 KiB of `a`; `b` carries the typed key and answers 4 tokens of 1,900 `a` and a number, few enough to be hidden in its own reply within milliseconds. `a`'s JSON file holds `Withheld`, no saved file holds `body-marker` or `aaaa`, and no `.b64` file of `a` is left; the result says `its content was removed`.
  - `earlier_files_lose_their_content_when_the_later_reply_is_too_slow`: 2 s deadline; `z` runs first and answers `{"id":"other"}`, `a` answers `{"id":"seen","note":"late-tok-1"}` and refers to `z`; `b` carries the typed key and answers `{"token":"late-tok-1"}` together with the slow body of `reply_whose_masking_cannot_finish_in_the_deadline_is_withheld`, but with 255 of its tokens, so that the reply stays within 256 values. `b` is withheld, `late-tok-1` is in neither the result nor a saved file, the files of `z` and `a` both hold `Withheld: a later step of this run`, and the result says `its content was removed` twice.
  - `earlier_file_that_cannot_be_rewritten_is_named`: `b`'s handler replaces `a`'s saved file with a folder of the same name and answers `{"token":"late-tok-1"}`. The result `says` `may hold a secret` and names the file. The same once more with the slow reply of the test before, and, with `b` answering `{"token":"late-tok-1"}` at once and `a` holding a base64 run over 4,096 characters, with a folder in place of `a`'s first `.b64` file, where `a`'s JSON file no longer holds `late-tok-1`.
  - `earlier_file_is_cleaned_before_the_next_request_goes_out`: as the first test, but `b` goes to a closed port, whose login is saved first. `a`'s file no longer holds `33333333330101`, although `b` got no reply.
  - `earlier_file_stays_when_a_later_reply_is_withheld_for_its_size`: `a` answers `{"id":"seen"}`, `b` carries the typed key and answers 257 tokens. `b` is withheld, `a`'s file still holds `seen`, and the result doesn't say `its content was removed`. (Passes today already: it guards D14.)

- [ ] **Step 2: Run them to see them fail:** `cargo nextest run -p http-runner earlier_file`.

- [ ] **Step 3: Implement.**
  - `replies.rs`: `save` and `rewrite` share one private function that writes the side files and the JSON. `rewrite` first deletes `<stem>.body-1.b64`, `-2` and so on until one is not found, then writes over the JSON file, so a crash in between leaves less, not more. Any other error while deleting is remembered: the next side files are still deleted and the JSON file still written, then the first error is returned. The same holds when a new side file can't be written: the JSON file names it anyway, and the error is returned. So in both cases the result names the file as one that may hold a secret. When `save` fails half-way it deletes its side files and its JSON file: nothing else would know of them.
  - `mask.rs`: `value_count` is how many values the masker holds.
  - `run.rs`: `ran` becomes `Vec<Ran>` with `struct Ran { name: String, summary: String, saved_to: Option<PathBuf>, outgoing: Arc<Outgoing>, status: StatusCode, masked_with: usize }`; `summary` is today's line in `ran`, `masked_with` the `value_count` its file was masked with. `replies` holds `Arc<Reply>`, and `MaskJob` and `Masked` pass `Arc<Outgoing>` and `Arc<Reply>`, so nothing is copied.
  - A reply that had to be checked (it was scanned, or the file sends one of its values) and ran out of time may have named a secret nobody read in time. So `Masked` gets `unread: bool`, true when `mask` ends in `OUT_OF_TIME` for such a reply (never for one over 32 MiB: its `reply` is `None`), and then every earlier file of the run loses its content, whatever the count says. `MaskJob::run` returns `None` when `reply_values` runs out of time, so `mask` has one place for it. A reply withheld for another reason (too many values, nested too deeply, over 32 MiB) teaches nothing, as today, and leaves the earlier files alone; the README says so (Task 8). A request still in flight at the deadline has no reply to check, so it changes no earlier file.
  - `async fn remask_earlier(&mut self, unread: bool)`: for every `Ran` with a file and (`unread` or `masked_with < self.masker.value_count()`), runs, unless `unread`, `masked_exchange` on a blocking thread under what is left of the deadline and calls `replies::rewrite`; then sets `masked_with`. Out of time, or `unread`: it writes `fn withheld_exchange(method: String, status: StatusCode, why: &str) -> Exchange` (the exchange `mask` builds today, now for both; `mask` passes `OUT_OF_TIME`) with the reason `a later step of this run may have named a secret in this one, and there was no time left to hide it.` and adds `; its content was removed, because a later step of this run may have named a secret in it and there was no time left to hide it` to the summary. In both cases a failed rewrite adds, instead of that note, `; it may hold a secret found later, because it cannot be written again: {why}`, with `why` masked as `save`'s error is today.
  - `send` calls it twice, the first time with `false`, the second with the reply's `unread`: right after `self.outgoing(request)`, whether that succeeded or not and before the check on the remaining time, and after a reply's own file is saved, before its report is written and before a withheld reply ends the chain. `remaining` and its check move to after the first call, so that `fetch` gets the time that is really left.
  - Always mask from the unmasked reply, never from the saved text: a value masked before could hide the start of a longer one.

- [ ] **Step 4: Run:** `cargo nextest run -p http-runner` → all pass.

- [ ] **Step 5: Lint, format, commit** the four files: "fix: remove a secret found late from the files the run already saved".

### Task 8: Say what http-runner does now

**Does:** Brings the README, the skill, the glossary, the component page and the list of open ideas in line with the code.
**Delivers:** R11
**Depends on:** Task 7
**Adds:** nothing new
**Size:** ~80

**Files:**

- Modify: `plugins/opt-in/mcp/http-runner/plugin.json`
- Modify: `plugins/opt-in/mcp/http-runner/README.md`
- Modify: `plugins/opt-in/mcp/http-runner/skills/http-runner/SKILL.md`
- Modify: `docs/components/http-runner.md`
- Modify: `docs/history.md`
- Modify: `GLOSSARY.md`

**Interfaces:**

- Consumes: the behaviour of Tasks 1 to 7
- Produces: nothing

- [ ] **Step 1: README.** "Confirming and forgetting a host": asked once per host and port; the entry to delete is the host's name for https on port 443, else `host:port`; a login from an older version counts for https on port 443. "Review `http-replies/`": secrets are hidden however the reply encodes them, over XML comments and CDATA, and when UTF-8 and Latin-1 are mixed up; files of the same run are written again when a secret is found later, and the secret is on disk until then; when no time is left for that, or a later reply that had to be checked could not be checked in time, the earlier files of the run lose their content and say so, also those of requests you must not repeat, and in every run when that reply is always too slow to check. "Masking does not catch": check every line against the code; "split" becomes "split over several fields", and "encoded in some other way" gets the example Base64; the line on a host the run did not call says host or port. New lines: a JSON reply nested deeper than 127 levels is not searched for credentials; a secret that starts or ends with a character outside ASCII, such as `ß`, can stay readable when a reply that sends Latin-1 without saying so has another such character right beside it, such as `©` or a curly quote; a secret that ends in a letter such as `à`, garbled by a wrong character set, can stay readable and be sent to another host when the API cuts the no-break space off its end before it repeats it; a number written another way than the reply or serde_json writes it (`15000000000` for `1.5e10`), and the shortened form of a number under four characters (`1E9`) or that has under four itself (`0.5000`); a Basic password made of fixed text and a number from a reply, whose fixed part can show; tokens of a reply that was withheld because it held too many values, was nested too deeply or was over 32 MiB are not looked for in earlier files. "Where typed values live" and `plugin.json`'s description say host and port. Limits: a reply with XML tags nested deeper than 256 levels is withheld when it must be checked, also when it isn't valid XML, such as two documents in a row; an XPath has at most 1,000 characters and 32 nested brackets, and one within these limits can still be slow, with no time limit to stop it: three nested `//a[…]` on a 1.8 KB reply of 256 nested elements take about 10 seconds, four more than a minute, and the server is blocked meanwhile; a value that makes `.` or `..` in an address is refused.
- [ ] **Step 2: SKILL.md.** In Method 2, "A host the user has not confirmed" becomes "A host and port the user has not confirmed", so another port of a confirmed host opens the page too, and a refusal is also final for a value typed for another port; in Method 3, the two XPath limits, the refused `.` and `..`, and that a path never nests `//` inside brackets, because such a path can block the server for minutes. No other change.
- [ ] **Step 3: Component page and glossary.** `docs/components/http-runner.md`: the login key ("each host's login once" becomes host and port), the limits before parsing, the misread forms, the rewriting. `GLOSSARY.md`: **Confirmed host**: "A host and port the user has approved on the login page; http-runner sends to no other."; **Typed value**: "… kept for one confirmed host …" stays true.
- [ ] **Step 4: `docs/history.md`.** Delete the four http-runner rows this plan delivers (hiding secrets, host and port, `.` and `..`, nested XML and XPath). The row on DHL and DPD stays. `main` has padded this table anew since the branch was cut, so a merge will conflict here: take `main`'s table and delete the four rows again.
- [ ] **Step 5: Check:** `npm run build:harnesses`, then `node scripts/test.mjs repo` and `npm run scan-skills` (it needs `pipx`: `nix shell nixpkgs#pipx -c npm run scan-skills`) and `npm run check:harnesses`, then `cargo clippy --workspace --all-targets --locked -- -D warnings`, `node scripts/test.mjs rust` (nextest and the doctests) and `cargo deny check` once for the whole branch. All pass. The task's report lists every line of the README's "Masking does not catch" with the test or the `file:line` that shows it is true.
- [ ] **Step 6: Format and commit** the six files: "docs: describe what http-runner hides, asks and refuses now".
