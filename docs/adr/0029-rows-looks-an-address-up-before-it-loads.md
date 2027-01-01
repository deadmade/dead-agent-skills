# rows reads a failed address lookup as unknown, fetch and search read it as private

`rows` looks the asked address up before it loads the page and the landed address after it, so that a lookup that comes
too late or fails can't skip the check. Behind a proxy a machine may resolve no name at all, while its browser loads
every page. So in `rows` a failed lookup means unknown, not private: a landing that is clearly private is refused when
the asked address is public or unknown, a public address that lands on an unknown one is refused too, and one that
can't be looked up either is read.

In `fetch` and in search a failed lookup still counts as private: there one address is judged on its own, and
refusing it is the safe answer.

## Considered options

- **Count a failed lookup as private in `rows` too.** Rejected: behind such a proxy every asked address would count as
  private, so `rows` would read a landing on a private address.
