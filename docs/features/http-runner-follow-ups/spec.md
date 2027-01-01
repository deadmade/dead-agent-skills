# http-runner follow-ups

## Summary

http-runner hides your logins in the replies where they could still be read, asks for a login per host and port, and
can no longer be crashed by a deeply nested reply or path, nor blocked by such a reply.

## Problem

http-runner promises that the agent never sees a login. Ten known gaps break that promise or the server: a reply can
write a secret in a way the mask doesn't know, a login for one port goes to every port of the host, a reply can change
which page is called, and nested XML or XPath can block or crash the server.

## Goals

- G1 A secret stays hidden however the reply writes it, also in files the run saved before it knew the secret.
- G2 A login goes only to the host and port it was typed for.
- G3 A reply can't change which page a request calls.
- G4 No nested reply blocks the server by its depth alone, and no nested path in a `.http` file crashes it. A slow path
  in your own file can still block it (Non-goals).

## Non-goals

- Secrets the API hashed, split over several fields or encoded in another way, such as Base64 of a token.
- Files saved by an earlier run.
- Character sets other than UTF-8 and Latin-1 mixed up with each other.
- A secret that starts or ends with a letter such as `ß`, in a reply that sends Latin-1 without saying so, right beside
  another such letter: the two melt into one wrong sign, and the rest of the secret stays readable (`pass-ß©` arrives as
  `pass-ߩ`).
- Looking in earlier files for the secrets of a reply that was withheld for its size: too many values, nested too
  deeply, or over 32 MiB. Those files stay as they are.
- A JSON reply nested deeper than 127 levels: it is shown without a search for credentials, as today. What you typed is
  still hidden in it.
- A JSON object or list that a reference passes on whole: its numbers are still written the way they are today.
- Large but flat replies: how long they take is not changed, except by faster masking.
- An XPath that stays within the limits but is slow. No time limit stops it, and a small, deeply nested reply is enough:
  three nested `//a[…]` on a 1.8 KB reply take about 10 seconds, four more than a minute. Only the author of the `.http`
  file can cause it.
- Moving or deleting the logins you saved before.

## Requirements

### P0

- **R1** A secret is hidden also when the reply writes any of its characters percent-encoded or as a number entity with
  leading zeros.
  - Given the typed secret `a~b'cd`, when a reply holds `a%7Eb%27cd`, `a~b&#039;cd` or `a~b&#x0027;cd`, then the agent
    and the saved file get `***`.
  - Given a reply of 1 MB and 256 secrets, when it is masked, then it takes no longer than before this change.
- **R2** A token that an XML reply pads with spaces or line breaks still counts as a secret when a later request sends
  it.
  - Given a login reply with `<token>` and the token on a line of its own, when the next request sends it in its address
    or body, then that request's reply is checked for credentials too.
- **R3** A secret is hidden also when an XML reply splits it with comments or CDATA sections.
  - Given `<token>1234<!--x-->5678</token>`, when the reply is masked, then neither `1234` nor `5678` can be read there.
  - Given a piece shorter than four characters, when the whole secret is at least four long, then that piece is hidden
    too.
- **R4** A secret with letters such as `é` is hidden also when the reply names the wrong character set.
  - Given a reply that says Latin-1 and sends UTF-8, or says UTF-8 (or nothing) and sends Latin-1, when it echoes a
    secret, then the secret is hidden, except in the one case under Non-goals.
- **R5** A number that is a secret is hidden, and passed on, exactly as the reply wrote it.
  - Given `"token": 18446744073709551616` or `"token": 1.5e10`, when the reply is masked, then the number can't be read.
  - Given a reference to that number, when the next request is sent, then it carries the same digits.
- **R6** A secret http-runner learns during a run is hidden also in the files that run already saved.
  - Given a secret that is only recognised when a later request is filled in or answered, when that happens, then every
    earlier file of the run, its `.b64` files included, no longer holds it.
  - Given too little time to do that, when the call ends, then those files hold no content and say why.
  - Given a later reply that had to be checked for secrets and could not be checked in time, when the call ends, then
    every earlier file of the run holds no content and says why, also when that reply named no new secret.
  - Given an earlier file that can't be written again, when the call ends, then the result names the file and says it
    may hold a secret.
- **R7** You confirm a host and type its login once per port.
  - Given a login for `localhost:5000`, when a request goes to `localhost:5001`, then the login page asks for
    `localhost:5001` and nothing is sent before you answer.
  - Given a login saved before this change, when a request goes to that host's normal https port (443), then it is used
    without asking; any other port asks once.
  - Given a reply value that holds what you typed for another port of the same host, when a request would send it, then
    the request is refused, as it is for another host today.

### P1

- **R8** A value from a reply can't turn part of an address into `.` or `..`.
  - Given a reply value `.` or `..`, a `.` next to a dot in the file, or an empty value next to dots in the file, when
    it would make a whole path part `.` or `..`, then the request is not sent and the result says why.
  - Given dots you wrote in the file yourself, or a value such as `v1.2`, when the request is sent, then nothing
    changes.
- **R9** An XML reply nested deeper than 256 levels is not read, so it can't block the server.
  - Given such a reply to a request that carried a secret, when it arrives, then you get its status and the reason, not
    its content.
  - Given 40,000 levels, when the reply arrives, then the answer takes well under a second.
  - Given such a reply to a request without a secret, or an HTML page with many unclosed tags, when it arrives, then it
    is shown as today.
- **R10** An XPath with more than 32 nested brackets or more than 1,000 characters is refused with a message, instead of
  crashing the server.
  - Given a path with 20,000 parentheses or 20,000 `|`, when it is used, then the result says which limit it breaks and
    the server goes on.

### P2

- **R11** The README, the skill, the glossary and the component page describe what http-runner now hides, asks and
  refuses.
  - Given the README's list of what masking does not catch, when it is read after this change, then every line is true.
