# A search's result pages wait out bot checks in the browser

Only the user's own `fetch` could load a page in the browser: `fetch.rs` said a DNS rebind between web-mcp's address
check and the browser's connect "could otherwise point the browser at the local network on a search result's behalf",
and `allow_private` doubled as "may use the browser". Search's page fetches never used it, and lost 213 result pages to
bot checks in 1,532 searches (59 on Stack Overflow). Cloudflare
refused the plain request whatever its user agent (9 of 9 measured), and the browser got the real page in 3 of 4 live
retries.

Now a search's page fetch that meets a **recognised** bot check (Cloudflare's `cf-mitigated: challenge`, or a known
check page) loads that page in the browser too: at most two pages a search, within about 12 s, behind both of today's
private-address checks (before the load, and on the address the browser landed on). "May use the browser" is its own
setting, apart from `allow_private`; search's fetches still refuse private addresses.

## Considered options

- **Keep search browser-free.** Rejected by the user: the goal is being treated as a normal user, and a person's browser
  reads these pages.
- **Only hosts the user's own fetch already passed.** Rejected: smaller risk, but it helps only after a fetch in the same
  process, so most of the 213 pages stay lost.

## Consequences

- **Accepted risk.** A hostile search result with a short-lived DNS name can still switch to a home-network address
  between the check and the browser's connect, and a page from the local network could reach a search reply. No prompt
  injection is needed for that, unlike the risk ADR 0017 accepts for `fetch`. The landing check still refuses a browser
  that ends on a private address, which narrows it to pages that answer without a redirect.
- **Accepted risk: requests the page sends.** The landing check runs after the load: a hostile result can redirect the
  browser to a private address, or its script can call one, and those requests are sent from the user's machine before
  web-mcp refuses the page. web-mcp keeps the page it landed on out of the reply, though a script could still carry an
  answer that allows it into the public page. A person's browser visiting that page would send them too. Accepted by the
  user at the branch's review (2026-12-19).
- A search that meets a bot check gets up to about 12 s slower. The limit was 8 s until 2026-12-24; the block log of
  2026-12-21 to 12-24 then showed 106 checks cleared, 102 of them under 8 s and all under 11 s.
- A bot check that doesn't clear is named as one in the search's "Not fetched" note, never returned as the page.
