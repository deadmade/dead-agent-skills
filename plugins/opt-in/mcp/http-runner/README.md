# http-runner

A stdio MCP server (`http-runner`, Rust, `tools/http-runner/`) with two tools. `run` sends one named request of a VS
Code REST Client `.http` file, after the named requests it refers to, and returns the real reply. `generate` writes a
starting `.http` file from a local OpenAPI 3 file. The `http-runner` skill tells the agent how to use them.

## Install

The `http-runner` binary ships with the plugin, which starts it directly. A plugin built from a checkout
(`npm run build:harnesses`) has no binaries, so its server doesn't start.

## Where typed values live

The agent never sees a login. The server opens a page in your browser and you type each host's values there. They are
saved unencrypted in `logins.json`, never in the project. The server creates the folder so that only your user can
read it; a folder that already exists keeps its own permissions, so check any folder you pick yourself:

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

The server calls a host only after you have confirmed it on that page, and it asks once per host. A confirmed host and
its values stay until you remove them: delete the host's entry from `logins.json`, and the next run that needs the host
opens the page again.

## Review `http-replies/` before committing it

`run` saves every exchange in `http-replies/` beside the `.http` file, so that fixtures can be built from real replies.
It masks every value you typed, in the plain, XML-escaped, JSON-escaped and percent-encoded spellings and as the Base64
of a Basic header. It also masks a reply value that a request sends in a header or a SOAP header. In the reply to a
request that carried a typed value or a masked reply value, it masks a value named like a credential: a JSON key, XML element or response header
containing `token`, `session`, `jwt`, `secret`, `password` or `apikey`, the name `sid`, `Set-Cookie` and `Authorization`.

Masking does not catch:

- A credential under an unusual name, in an XML attribute or as an item of a list, until a request sends it in a header.
- A credential in the reply to a request that carried neither a typed value nor a masked reply value, until a request
  sends it in a header.
- A reply value shorter than four characters.
- A secret the carrier hashed, split or encoded in some other way.
- A value saved for a host the run did not call.
- A file saved by an earlier run, which a later run never rewrites.
- Names, addresses and other personal data, which stay readable because fixtures need them.

A real field with a credential-like name shows as `***` in the saved reply, or as nines when it holds only digits. A
masked value is replaced everywhere in that run, not only in its own field: a `token_type` of `Bearer` also hides the
word `Bearer` in every other place it appears.

One reply can add at most 256 such values, 64 KiB in all, counting the values a file takes from it by reference. A reply
over either limit is withheld, and so is a reply over 32 MiB once decompressed or one whose masking cannot finish before
the call's deadline. The result and the saved file keep its status, say why and that the request completed at the
carrier, hold none of its body or headers, and the chain stops there. A reply withheld for masking time also saves none
of the request's text.

A reference selects a value and never computes one: an XPath function other than `local-name()` and `name()` in a
predicate, a result that is not a node set, a parent element or the document root, and a JSONPath `?` filter are refused,
because a changed copy of a value, or several values joined, gets past masking. A reference into XML nested deeper than
256 levels is refused too.
