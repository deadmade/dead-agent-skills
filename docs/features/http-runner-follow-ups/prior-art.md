Source check (opus, every link opened): 35 confirmed, 2 not supported as worded, 0 couldn't open; the two are corrected below. That sxd has no nesting limit was measured in this run, see flow.md's Grounding.

Gaps: libxml2 and Anthropic SDK sources are from master/main; serde_json's Cargo.toml is tag 1.0.149 (lock: 1.0.157); XPath 1.0 spec not read; sxd behaviour read from local crate source; no comparable found for a matcher tolerant of many spellings, or for rewriting already-written output.

# (a) Masking

**1. Derived exact strings.** Each secret is expanded by registered encoders into more literals; matches are merged and replaced. Used by [GitHub runner](https://raw.githubusercontent.com/actions/runner/main/src/Sdk/DTLogging/Logging/SecretMasker.cs) ([encoders](https://raw.githubusercontent.com/actions/runner/main/src/Sdk/DTLogging/Logging/ValueEncoders.cs): Base64 at three alignments, JSON, URI, XML, shell variants).
Good: simple, auditable. Cost: one encoder per spelling; GitHub says [redaction is not guaranteed](https://docs.github.com/en/actions/reference/security/secure-use) [source]. Bad fit for unbounded spellings such as leading zeros [inferred].

**2. Exact value only; the user registers variants.** [Hurl](https://hurl.dev/docs/templates.html#secrets), [vcrpy](https://vcrpy.readthedocs.io/en/latest/advanced.html#replace-secrets-with-placeholders). [GitLab](https://docs.gitlab.com/ci/variables/#mask-a-cicd-variable) also matches exactly, but offers no variants.
Good: predictable. Cost: modified forms leak [source: same pages]; vcrpy warns short values replace unrelated text [source]. Bad fit when the server picks the spelling [inferred].

**3. Tolerant matcher** (this codebase's `mask.rs`). Catches mixed spellings that whole-string variants miss; cost grows with each form [inferred]. Decode-then-match is another option; no source found using it.

**Late secrets.** GitHub says [register before output](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands#masking-a-value-in-a-log), and [delete a leaked log and rotate](https://docs.github.com/en/actions/reference/security/secure-use). vcrpy filters when the cassette [is saved](https://vcrpy.readthedocs.io/en/latest/advanced.html#save-and-load-hooks); Hurl marks a capture [`redact`](https://hurl.dev/docs/capturing-response.html#redacting-secrets). Holding output until the run ends would cover late digits; already-saved replies need a rewrite [inferred].

# (b) Login keys

**1. Host only.** [.netrc](https://everything.curl.dev/usingcurl/netrc.html); cookies [ignore ports](https://www.rfc-editor.org/rfc/rfc6265#section-8.5). Good: one login covers all ports. Cost: another service on the host receives it [source: RFC 6265]. Bad fit for shared hosts or localhost [inferred].

**2. Scheme, host, port.** curl [CVE-2022-27776](https://curl.se/docs/CVE-2022-27776.html) fixed leaking credentials to another port or scheme; reqwest 0.13.5 [strips auth on any of the three](https://docs.rs/reqwest/0.13.5/src/reqwest/redirect.rs.html#239) (this client disables redirects). Cost: http and https, or a new port, prompt again [inferred]. `Url::port()` is `None` for default ports, so use [`port_or_known_default`](https://docs.rs/url/2.5.9/url/struct.Url.html#method.port_or_known_default) or `origin()`.

**3. Host[:port], configurable scope.** [git](https://git-scm.com/docs/gitcredentials#_credential_contexts) compares protocol and host exactly ([host includes port](https://git-scm.com/docs/git-credential)), ignoring path by default. Flexible, but more rules to explain [inferred].

**Old entries.** npm 9 requires [URI-scoped credentials](https://docs.npmjs.com/cli/v9/configuring-npm/npmrc/#auth-related-configuration) and offers [`npm config fix`](https://docs.npmjs.com/cli/v9/commands/npm-config/#fix). Chromium [moves http credentials to https](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/chrome/browser/password_manager/credential_manager_browsertest.cc) for HSTS hosts. Here the old entry does not say which port was confirmed, so asking again is safest; auto-upgrading to https:443 is a guess [inferred].

# (c) Dot segments

- The [URL standard](https://url.spec.whatwg.org/#path-state) treats `.`, `%2e`, `..`, `.%2e`, `%2e.`, `%2e%2e` (any case) as dot segments, so encoding cannot protect them.
- **Check the assembled path, then refuse**: [anthropic-sdk-typescript](https://raw.githubusercontent.com/anthropics/anthropic-sdk-typescript/main/src/internal/utils/path.ts) (also `;` suffixes and empty params). This catches `.{{x}}` [inferred].
- A literal `..` denylist [misses `%2e%2e`](https://github.com/anthropics/anthropic-sdk-csharp/issues/248) [source]. Apply before `Url` parsing, which normalises; the URL standard also reads `\` as `/` and drops tabs and newlines, so the check must too [inferred].

# (d) Depth limits

- **Inside the parser.** libxml2 caps elements at [256, or 2048 with HUGE](https://raw.githubusercontent.com/GNOME/libxml2/master/parser.c) (`nodePush`) and [XPath recursion at 5000, 1000 on Windows](https://gitlab.gnome.org/GNOME/libxml2/-/raw/master/xpath.c), counting each `(` as several frames. serde_json starts at [128](https://docs.rs/serde_json/1.0.157/src/serde_json/de.rs.html#63).
- **Pre-scan.** sxd has no parser limit (local source), so count before [`Factory::build`](https://docs.rs/sxd-xpath/0.4.2/sxd_xpath/struct.Factory.html#method.build) and XML parsing [inferred]. The scan must skip comments, CDATA and quoted text, and cover every parse call, including the credential scan [inferred].

# Constraints from specs and crates

- XML [CharRef](https://www.w3.org/TR/xml/#sec-references) is `&#[0-9]+;` or `&#x[0-9a-fA-F]+;`: leading zeros are legal.
- [CDATA (2.7) and comments (2.5)](https://www.w3.org/TR/xml/) can split an element's text, so read all its text nodes [inferred].
- [`Encoding::decode`](https://docs.rs/encoding_rs/0.8.44/encoding_rs/struct.Encoding.html#method.decode) lets a BOM override the label and replaces malformed bytes; a wrong label can garble a secret past matching [inferred].
- [`RawValue`](https://docs.rs/serde_json/1.0.157/serde_json/value/struct.RawValue.html) keeps original number text behind `raw_value`. [`arbitrary_precision`](https://raw.githubusercontent.com/serde-rs/json/v1.0.149/Cargo.toml) would [unify across the workspace](https://doc.rust-lang.org/cargo/reference/features.html#feature-unification) and has [broken tagged enums](https://github.com/serde-rs/json/issues/505).
