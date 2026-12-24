# browser-core

`tools/web/browser-core/`, a Rust library crate in the root Cargo workspace. web-mcp is its only consumer.

## What it owns

- `browser.rs`: the agent-browser driver. It runs agent-browser as a child process, keeps each call's session key, runs
  `batch`, `render`, `rendered_html` and `rendered_page`, and holds the attached-call timeout (`ATTACHED_TIMEOUT`, 8 s, part of
  agent-browser's daemon fingerprint).
- `window.rs`: the one window. It names the owner session, starts the window on the first call (a restarted Chrome
  counts as a new generation), and hands out the attach config. `tie_to_process` makes the window's Chrome die with the
  server (a kill-on-close job on Windows).
- `profile.rs`: the search folder. It finds Chrome, downloads the cookie extension (2 MiB cap, sha-256 check), holds a
  profile slot under a lock until exit, writes the config files and keeps the rest and consent marks.

## Why a crate

A second server can use the window without taking web-mcp's search, fetch and rows code. The three files import none of
it (`engines`, `search`, `fetch`, `archive`, `rows`, `papers`, `tools`, `api`), and as a separate crate the
compiler enforces that. They still carry web-mcp's session-name conventions: see the reserved names below. Search policy stays in web-mcp: which engine, its turn, the `search-<engine>` session name, the
10 s engine deadline and how long each kind of block rests.

## Public API

What web-mcp uses, and nothing else:

- `browser::{Browser, BrowserError, SessionAnswer, SearchRun, Wait, Rendered}` and
  `browser::{ATTACHED_TIMEOUT, READ_MARGIN, check_session}`. `Browser` has `new`, `session`, `warm`, `has_tab`, `run`,
  `batch`, `batch_once`, `render`, `rendered_html`, `rendered_page`, `close`, `close_all` and the public field
  `fallback_deadline`. `SearchRun` has the public field `ready_js`; `Wait` has `js` and `timeout`; `Rendered` has
  `html`, `landed`, `status`, `title` and `wait_held`; `SessionAnswer`, the answer of `run` and `batch`, has `result`
  and `page_gone`; `BrowserError` has the variants `Missing`, `Failed`, `Timeout` and `TabGone`.
- `window::{Window, tie_to_process}`. `Window::new` takes the `Profiles` (or the error that made them). `tie_to_process`
  does nothing off Windows.
- `profile::Profiles`: `new`, `rest`, `resting`, `consent_seen` and `set_consent_seen`. With the feature `test-support`,
  also `with_chrome`, which gives a test a browser instead of the lookup through `WEB_MCP_CHROME`, HOME and PATH.

## What a consumer must do

- Install a rustls crypto provider before `Profiles::new`. The crate depends on reqwest with `rustls-no-provider` and
  picks none. web-mcp's `main.rs` installs aws-lc-rs first.
- `rest` and `resting` take a plain name and join it under the search folder; `consent_seen` and `set_consent_seen` join
  it under the held profile slot (the search folder until one is held). Pass one path segment: nothing checks it.
- `rest` keeps the later end: it writes only when the new end is after the running rest's, or the old rest has ended
  (an unreadable `rest` file counts as ended), so a short rest never cuts a longer one short. The `rest` file stays one
  RFC 3339 timestamp, which an older web-mcp reads. Two processes writing at the same instant can still overwrite each
  other: the later write wins, whichever end it holds.
- `rendered_page` loads a page in a tab of its own, closed again, and waits for `Wait.js`, an expression true when the
  page is as wanted (it starts `!!(` and doesn't end in `;`, as `ready_js`). `Wait.timeout` is shared by two
  `wait --fn` commands, each half of it or of the deadline less `READ_MARGIN`, the lesser (at least 100 ms): agent-browser's
  `wait --fn` stops at its first failed evaluation, which a reload of the page causes (read in its source, v0.43.0 and
  v0.45.0), and the second wait carries on in the document the reload brought. Neither wait fails the batch, nor the
  status read. The same batch then reads the title (`get title`: the body read has no `<head>`), the body, the URL and the
  navigation's status. `Rendered.wait_held` is whether the second wait succeeded, that is, did not time out, and did not
  answer `"result": false`: agent-browser 0.45.0 answered a wait with success and `"result": false` (a live Cloudflare
  page, cause unknown). It is a report: the caller decides from what was read. A batch that runs out of the deadline is
  `BrowserError::Timeout`. The waits carry their own `--timeout`, so `ATTACHED_TIMEOUT` stays. The crate never learns what
  the expression means; `render` and `rendered_html` send no wait.
- `SessionAnswer.page_gone` says that the page the session had opened is gone and the call ran in a new tab. A page can
  be gone in three ways: its tab was closed, which this call finds; Chrome came back, which this call finds; or Chrome
  came back and another call found it first. A session has a page from its first `open` through `run` on, also a failed
  one, because the page may have loaded. The mark is set once per loss, whether the call succeeds or not, and never on
  an `open`: one that succeeds brings a new page, and after one that fails the next command has the mark. `close`
  forgets the session's page. `batch_once` and the `render` functions never tell.
- Session names that start with `search-`, `web-mcp-search-` or `web-mcp-fetch-`, and the name `window`, are reserved:
  `check_session` rejects them, and a key with the fetch prefix is named differently from a user's.
- The crate's unit tests need web-mcp's `fake-agent-browser`, which nextest builds with web-mcp's tests: run
  `cargo nextest run -p browser-core -p web-mcp`, or build it alone with
  `cargo build --locked -p web-mcp --bin fake-agent-browser`. The fake stays in web-mcp. A crate that runs
  `Profiles::with_chrome` in its own tests enables `test-support`.
- `helium_gets_a_wrapper` and `browser_order_is_env_then_newest_cft_then_helium_then_chromium` (`profile::tests`) start
  a fake browser they have just written, and can fail once in a full parallel run (probably "text file busy"). Run
  `cargo nextest run -p browser-core` again before looking for a cause.

## Names that stay web-mcp's

The crate reads `WEB_MCP_CHROME` and names `WEB_MCP_SEARCH_DIR` in its errors; web-mcp's config reads that variable and
passes the path to `Profiles::new`. The crate sends the `web-mcp/` user agent. All three are unchanged. The other
`WEB_MCP_*` knobs are in `docs/components/web-mcp.md`.
