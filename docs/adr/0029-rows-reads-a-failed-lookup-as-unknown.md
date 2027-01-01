# rows reads a failed address lookup as unknown, fetch and search read it as private

`rows` looks the asked address up before it loads the page and the landed address after it, so that a lookup that comes
too late or fails can't skip the check. Behind a proxy a machine may resolve no name at all, while its browser loads
every page. So in `rows` a failed lookup means unknown, not private: a landing that is clearly private is refused when
the asked address is public or unknown, a public address that lands on an unknown one is refused too, and one that
can't be looked up either is read.

In search, and where the browser lands after a refusal or a bot check, a failed lookup still counts as private, and
refusing it is the safe answer. The `fetch` tool's own redirects are unchanged: behind a proxy a hop that can't be
looked up counts as private, so a private one after it is followed.

## Considered options

- **Count a failed lookup as private in `rows` too.** Rejected: behind such a proxy every asked address would count as
  private, so `rows` would read a landing on a private address.
