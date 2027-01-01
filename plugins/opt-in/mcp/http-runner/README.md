# http-runner

A stdio MCP server (`http-runner`, Rust, `tools/http-runner/`) with two tools. `run` sends one named request of a VS
Code REST Client `.http` file, after the named requests it refers to, and returns the real reply. `generate` writes a
starting `.http` file from a local OpenAPI 3 file. The `http-runner` skill tells the agent how to use them.

## Install

The `http-runner` binary ships with the plugin, which starts it directly. A plugin built from a checkout
(`npm run build:harnesses`) has no binaries, so its server doesn't start.

## Where typed values live

The agent never sees a login. The server opens a page in your browser and you type the values for each host and port
there. They are saved unencrypted in `logins.json`, never in the project. The server creates the folder so that only
your user can read it; a folder that already exists keeps its own permissions, so check any folder you pick yourself:

- Linux: `$XDG_DATA_HOME/http-runner/`, or `~/.local/share/http-runner/` when that is not set.
- Windows: `%LOCALAPPDATA%\http-runner\`.

Set `HTTP_RUNNER_DIR` to keep the file somewhere else.

Codex passes `HTTP_RUNNER_DIR`, `XDG_DATA_HOME` and the proxy variables on too. When `HTTP_RUNNER_DIR`, or on Linux
`XDG_DATA_HOME`, names another folder than the default, logins typed only in Codex while it did not pass these variables
on are asked for again. The old `logins.json` stays in the default folder; delete it only when no other program still
runs http-runner without that variable. Use an absolute path: where a relative one ends up depends on the harness.

With a proxy set, list `localhost`, `127.0.0.1` and your internal hosts in `NO_PROXY`, or requests to them go through the
proxy.

## Confirming and forgetting a host

The server calls a host and port only after you have confirmed them on that page, and it asks once for each. It fills a
value only into requests to the host and port you typed it for, and it refuses to send a reply value there that holds
what you typed for another host or port. It recognises such a value in every form that masking does (see below); what
masking misses can mostly be sent too.

A confirmed host and port and their values stay until you remove them: delete the entry from `logins.json`, and the next
run that needs it opens the page again. The entry's name is:

- the host alone for https on port 443, such as `api.example.com`. A login saved by an older version, which did not
  keep the port, counts for https on port 443; any other port asks you once more.
- `host:port` for everything else, such as `api.example.com:8443`, or `localhost:80` for plain http without a port.

## Review `http-replies/` before committing it

`run` saves every exchange in `http-replies/` beside the `.http` file, so that fixtures can be built from real replies.
It masks these secrets there and in its result:

- Every value you typed for the hosts and ports the run calls, including any space around it, and the Base64 of a Basic
  header.
- A reply value that a request of the file sends in a header or a SOAP header.
- In the reply to a request that carried a typed value or a masked reply value, a value named like a credential: a JSON
  key, XML element or response header containing `token`, `session`, `jwt`, `secret`, `password` or `apikey`, the name
  `sid`, `Set-Cookie` and `Authorization`.

A secret is masked whether the reply writes its characters plain, XML-escaped, JSON-escaped, percent-encoded or mixed,
also with XML comments or CDATA marks between them. It is also masked when the API or this server reads UTF-8 as
Latin-1 or Latin-1 as UTF-8. Latin-1 here is windows-1252, as browsers read it, or, in the API only, plain ISO-8859-1.

A real field with a credential-like name shows as `***` in the saved reply, or as nines when it holds only digits. A
masked value is replaced everywhere in that run, not only in its own field: a `token_type` of `Bearer` also hides the
word `Bearer` in every other place it appears.

### Secrets found late

A run can learn a secret after it has saved a reply that holds it. It then writes the earlier files of the same run
again with that secret masked. Until then the secret is on disk.

Earlier files lose their content instead, and the files and the result say so, when:

- No time is left to mask them again.
- A later reply had to be checked for secrets and could not be checked in time. When that reply is always too slow to
  check, this happens in every run.

This also happens to the files of requests you must not repeat, such as one that creates an order. When a file cannot be
written again, the result says that it may hold a secret.

### Masking does not catch

Values it does not look for:

- A credential under an unusual name, in an XML attribute or as an item of a JSON list, unless a request of the file
  sends it in a header or a SOAP header.
- A credential inside an object or a list under a credential name, such as `{"token":{"value":"…"}}`, because only the
  value's own name counts, with the same exception.
- A credential in the reply to a request that carried neither a typed value nor a masked reply value, with the same
  exception. A whole object that holds a masked value doesn't count as one, unless a request sends that object in a
  header.
- A credential in the body of a reply that is neither valid JSON nor valid XML, such as `access_token=…`, one JSON
  document per line, or HTML with an unclosed tag. What you typed is still masked there.
- A credential in the body of a JSON reply nested deeper than 127 levels, which is not searched for names. What you
  typed is still masked there.
- A reply value shorter than four characters. With spaces around it, it can be hidden together with them, but never
  alone.
- A login shorter than four characters. The page takes none, but you can write one into `logins.json` by hand. Garbled
  by a wrong character set, it can also be sent to another host or port.
- A value saved for a host or port the run did not call.
- Names, addresses and other personal data, which stay readable because fixtures need them.

Secrets written in another way:

- A secret the carrier hashed, split over several fields, escaped twice or encoded in some other way, such as Base64 of
  a token.
- A secret of digits only where another digit stands right beside it, such as `0012345678` for `12345678`, unless a
  request of the run sent them joined like that.
- A number written in another way than the reply that brought it or this server writes it, such as `15000000000` for
  `1.5e10`.
- The other form this server gives a number, when the number or that form is under four characters: `1000000000.0` for
  `1E9`, or `0.5` for `0.5000`.
- The fixed part of a Basic password made of fixed text and a number from a reply. With `12` before the number
  `12345.10`, a reply that writes `1212345.1` shows as `12***`.
- Most of a secret that starts or ends with a character outside ASCII, such as `ß`, when a reply sends Latin-1 without
  saying so and has another such character right beside it, such as `©` or a curly quote.
- A secret that ends in a letter such as `à` or `Å`, when the API reads it in a wrong character set and cuts the space
  or control character off its end before repeating it. A login like that can also be sent to another host or port.
- A login that was mixed up twice before this server saw it: the API read it in a wrong character set and also names a
  wrong one for its reply. It can also be sent to another host or port.
- A secret with a character outside ASCII that the API garbled in another way: often when it read it as windows-1250 or
  windows-1251, for some letters (`ä`, `ü`) as ISO-8859-15, or when it replaced or left out single bytes. `Łódź` can
  come back with a replacement character, a `?` or nothing in the middle of its `Ł`. A login like that can also be sent
  to another host or port.
- A login you typed with a space before or after it, when a reply repeats it without that space. It can also be sent to
  another host or port.
- A token with white space outside ASCII around it, such as a no-break space, in a reply that names a wrong character
  set or sends Latin-1 without saying so, when a later reply repeats it without that.
- A token that starts or ends with a character that does not show and is no white space, such as a zero-width space,
  when a later reply repeats it without that character.
- A token with a character outside ASCII from a reply that sends Latin-1 without saying so, or that names a wrong
  character set other than Latin-1, when a later reply writes it correctly.
- The rest of a secret whose first character is also the last one of a masked value right before it: `tok-abcX` and
  `Xsecret123`, written `tok-abcXsecret123`, show as `***secret123`. A `+` counts as a space here, and a masked value
  can end in one.

Files it does not clean:

- A file saved by an earlier run, which a later run never rewrites.
- The earlier files of a run, when a later reply is withheld because it holds too many values, is nested too deeply or
  is over 32 MiB: they are not searched for the tokens of that reply.

## Limits

A reply is withheld when:

- It adds more than 256 values named like credentials or sent in a header to the mask, or more than 64 KiB of them. A
  token written with different white space around it counts once for each way; in XML, plain spaces, tabs and line
  breaks don't count.
- It is over 32 MiB once decompressed.
- Its masking cannot finish before the call's deadline.
- It must be checked for credentials and nests XML tags deeper than 256 levels. Some replies that are not valid XML are
  withheld for this too, such as two documents in a row; one with an unclosed tag is shown.

The result and the saved file keep its status, say why and that the request completed at the carrier, hold none of its
body or headers, and the chain stops there. A reply withheld for masking time also saves none of the request's text.

A reference selects a value and never computes one, because a changed copy of a value, or several values joined, gets
past masking. These are refused:

- An XPath function other than `local-name()` and `name()` in a predicate, a result that is not a node set, a parent
  element or the document root, and a JSONPath `?` filter.
- An XPath of more than 1,000 characters or with more than 32 nested brackets.
- A reference into XML nested deeper than 256 levels.
- A reply value that turns a part of the address into `.` or `..`, because that calls another page.
- A request with a reply value that could not be checked for a garbled login or token before the call's deadline. This
  can only happen when the run knows a secret with a character outside ASCII.

An XPath within these limits can still be slow, and no time limit stops it. On a 1.8 KB reply of 256 nested elements,
three nested `//a[…]` can take about 10 seconds and four more than a minute, and the server can be blocked meanwhile.

When you typed the same value for two hosts or ports that one run calls, a reply value that holds it is refused for
both, although the file is right.
