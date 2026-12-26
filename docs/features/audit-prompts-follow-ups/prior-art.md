# Prior art: masking secrets in text, attributing turns to typed prompts

Source check (2026-12-24, a fresh agent on another model, every link opened): 4 of 4 `[source]` claims supported, 2 of
them corrected here; 0 links couldn't be opened. Of the linked but unmarked claims, 2 were not supported and are gone; the
inferences that didn't follow are gone or relabelled.

Gaps: no official npm page for the `npm_` format (only gitleaks' rule). `AWS_SECRET_ACCESS_KEY` was not researched. No
maintainer notes on false positives were found (one search timed out). The code links point at the default branch as it
stood on 2026-12-24, not at a pinned version.

## Masking secrets

**Approach 1: one rule per token prefix** (gitleaks, trufflehog)

- [gitleaks' default config](https://raw.githubusercontent.com/gitleaks/gitleaks/master/config/gitleaks.toml): `ghp_`,
  `gho_`, `ghu_` and `ghs_` with 36 letters or digits, `glpat-` with 20 of `[\w-]`, `npm_` with 36 letters or digits [source].
- Costs: misses formats that change [inferred].
  [GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-authentication-to-github#githubs-token-formats)
  is moving `ghs_` to `ghs_APPID_JWT` [source]; that form has `_` and `.` in it, so a letters-and-digits rule misses it
  (measured by the source check).
- Bad fit: a secret with no prefix, such as a password or an Azure account key [inferred].

**Approach 2: a secret-sounding name, a separator, a value** (gitleaks' generic rule, detect-secrets, Sentry)

- gitleaks' keywords are `access`, `auth`, `api`, `credential`, `creds`, `key`, `password`, `secret` and `token`, with an
  entropy floor. No `pat` [source].
- [detect-secrets](https://raw.githubusercontent.com/Yelp/detect-secrets/master/detect_secrets/plugins/keyword.py) lists
  `password`, `passwd`, `pwd`, `secret`, `api_?key`, `account_?key` and more; also no `pat` [source]. "the password is
  hunter2" has no separator and no quotes, so it isn't matched [inferred].
- [Sentry](https://docs.sentry.io/security-legal-pii/scrubbing/server-side-scrubbing/) matches names and values that
  contain such a word, and warns that substrings over-scrub: a field `exp` removes "Unexpected error" [source].
- Bad fit: prose, where "token" and "secret" are ordinary words [inferred].

**Approach 3: rules on the value's structure**
([Sentry Relay](https://raw.githubusercontent.com/getsentry/relay/master/relay-pii/src/regexes.rs))

- Its bearer rule is `(?i)\b(Bearer\s+)([^\s]+)`, the same shape as ours, so it masks the word after "bearer" in prose too
  [source for the rule, inferred for the effect].
- Its PEM rule covers public and private keys and needs the END line [source].

**PEM.** gitleaks and
[trufflehog](https://raw.githubusercontent.com/trufflesecurity/trufflehog/main/pkg/detectors/privatekey/privatekey.go)
match private keys only, and need the end of the block [source]. So none of the three masks a block that was cut off
[inferred]; ours does, and that is our own choice.

**Bearer.** [RFC 6750](https://www.rfc-editor.org/info/rfc6750/) allows letters, digits and `-._~+/`, then `=`, in the
token [source]. A length floor alone doesn't spare prose: "bearer authentication." still matches (measured by the source
check).

**Azure.** The key sits in `AccountKey=` of a `;`-separated
[connection string](https://learn.microsoft.com/en-us/azure/storage/common/storage-configure-connection-string) [source].

**GitLab.** `glpat-` is the [default prefix](https://docs.gitlab.com/security/tokens/#token-prefixes) of an access token,
and an administrator can change it [source], so the `..._PAT=` assignment mask still earns its place [inferred].

## Crediting tool calls to a typed prompt

No comparable code found. [gbrain #5117](https://github.com/garrytan/gbrain/issues/5117) is about which user records a
person typed: over 150 sessions, 618 were `human`, 1,519 task notifications and 155 without an origin, none of those 155
typed. It proposes to keep only `origin.kind: human` and never to classify by message text [source]. That rule can't work
here: T3 Code's typed prompts carry `turnOrigin: sdk` (measured, flow.md **Grounding**). Whether the work after a task
notification belongs to the typed prompt before it has no precedent.
