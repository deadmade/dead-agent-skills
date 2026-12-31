//! The `search` tool's web side: Google, Bing and `DuckDuckGo` (Brave when a search names it) read in web-mcp's own
//! browser, fused, the top pages fetched, then BM25 over this search's own snippets and pages.

use std::collections::HashMap;
use std::fmt::{self, Write as _};
use std::path::Path;
use std::sync::Arc;
use std::time::{Duration, Instant};

use browser_core::browser::{ATTACHED_TIMEOUT, BrowserError, READ_MARGIN, SearchRun};
use futures::future::join_all;
use jiff::Timestamp;
use rmcp::RoleServer;
use rmcp::service::RequestContext;
use serde_json::{Map, Value, json};
use url::Url;

use crate::Ctx;
use crate::archive::{Archive, Item};
use crate::engines::{Block, Engine, Found, Parsed};
use crate::fetch::{self, GetOpts, UseBrowser, slash};
use crate::fuse::{final_order, fuse, normalise};
use crate::guard::{self, Scan, UNTRUSTED};
use crate::limits::HostLimits;
use crate::rank::{Hit, MemIndex, PassageDoc};

pub use crate::engines::Since;

/// Each engine's whole budget in a search, from the moment it wins its turn.
pub const ENGINE_DEADLINE: Duration = ATTACHED_TIMEOUT.saturating_add(READ_MARGIN);

/// How many fused results are fetched.
const TOP: usize = 5;
/// The most `search` waits for one page (download, extraction and indexing).
const PAGE_WAIT: Duration = Duration::from_secs(3);
/// The page's own download deadline: it carries on in the background after `PAGE_WAIT`.
const PAGE_DEADLINE: Duration = Duration::from_secs(30);
/// How many of a search's pages that met a recognised bot check are loaded in the browser (ADR 0021).
const MAX_CHECKED_PAGES: usize = 2;
/// The most `search` waits for those, together: two `wait`s of 5 s within the browser's read margin.
const CHECK_PAGE_WAIT: Duration = Duration::from_secs(12);
/// The most a typed search's wait takes beyond the read margin: web-mcp-google-block/findings.md's slowest typed wait
/// was 2.9 s, and a fallback load needs the rest of the deadline.
const TYPED_WAIT: Duration = Duration::from_secs(4);
/// The most typing from a home page waits for its search box.
const HOME_BOX_WAIT: Duration = Duration::from_secs(3);
/// What the home-page typing batch leaves of the engine's deadline, so that when it fails or runs out (the tab raise,
/// the home page's load, the box wait and the keys all count) the result URL still loads: a tab's first search had the
/// whole deadline for that before it typed.
const URL_RESERVE: Duration = Duration::from_secs(4);
/// The most a search waits in line for an engine's turn: six searches ahead that each use a whole `ENGINE_DEADLINE`,
/// or about four if each render also fails (closing the tab holds the turn up to 6 s longer).
const QUEUE_WAIT: Duration = Duration::from_mins(1);
/// Passages BM25 hands to the final order.
const RANKED: usize = 50;
/// The engines a search runs when it names none; Brave runs only when a search names it.
const WEB: [Engine; 3] = [Engine::Google, Engine::Bing, Engine::DuckDuckGo];

#[derive(Debug)]
pub enum SearchError {
    Failed(String),
}

impl fmt::Display for SearchError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Failed(m) => f.write_str(m),
        }
    }
}

/// What a search is narrowed to; no engines means all of the mode's.
#[derive(Debug, Default)]
pub struct Filter {
    pub engines: Vec<Engine>,
    pub since: Option<Since>,
}

fn names(engines: &[Engine]) -> String {
    engines
        .iter()
        .map(|e| e.name())
        .collect::<Vec<_>>()
        .join(", ")
}

/// The filter for comma-separated `engines` in the web (or, with `papers`, the paper) mode.
///
/// # Errors
/// An unknown engine, or one of the other mode.
pub fn filter(engines: Option<&str>, since: Option<Since>, papers: bool) -> Result<Filter, String> {
    let mode: Vec<Engine> = Engine::ALL
        .into_iter()
        .filter(|e| e.papers() == papers)
        .collect();
    let mut out = Vec::new();
    for name in engines
        .unwrap_or("")
        .split(',')
        .map(str::trim)
        .filter(|n| !n.is_empty())
    {
        let e = Engine::from_name(name)
            .ok_or_else(|| format!("unknown engine {name}; known engines: {}", names(&mode)))?;
        if e.papers() != papers {
            return Err(if e.papers() {
                format!("{} is a paper engine; use papers: true", e.name())
            } else {
                format!("{} is a web engine; leave papers off", e.name())
            });
        }
        if !out.contains(&e) {
            out.push(e);
        }
    }
    Ok(Filter {
        engines: out,
        since,
    })
}

impl Filter {
    /// The filter as one line, e.g. `web engines: bing, since: week`; empty when it narrows nothing.
    pub fn describe(&self, papers: bool) -> String {
        let mut parts = Vec::new();
        if !self.engines.is_empty() {
            let mode = if papers { "paper" } else { "web" };
            parts.push(format!("{mode} engines: {}", names(&self.engines)));
        }
        if let Some(s) = self.since {
            parts.push(format!("since: {}", s.as_str()));
        }
        parts.join(", ")
    }
}

/// What became of one engine's run in a search, as `blocks.jsonl` names it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Outcome {
    Ok,
    Empty,
    Captcha,
    /// A first consent page, which waits a search out to clear.
    Consent,
    /// A consent page met again, or Brave's or Google's check or 403 page: the engine rests.
    Blocked,
    Busy,
    Timeout,
    Resting,
    Unrecognised,
    /// Google's result links resolving to nothing, its usual soft block.
    Unresolved,
    Error,
}

impl Outcome {
    const fn as_str(self) -> &'static str {
        match self {
            Self::Ok => "ok",
            Self::Empty => "empty",
            Self::Captcha => "captcha",
            Self::Consent => "consent",
            Self::Blocked => "blocked",
            Self::Busy => "busy",
            Self::Timeout => "timeout",
            Self::Resting => "resting",
            Self::Unrecognised => "unrecognised",
            Self::Unresolved => "unresolved",
            Self::Error => "error",
        }
    }
}

/// How an engine's page was loaded, as `blocks.jsonl` names it.
#[derive(Clone, Copy)]
enum Load {
    /// Typed into the result page the tab held, or into the engine's home page.
    Typed,
    /// Typing was tried and the result URL loaded instead.
    Fallback,
    Url,
}

impl Load {
    const fn as_str(self) -> &'static str {
        match self {
            Self::Typed => "typed",
            Self::Fallback => "fallback",
            Self::Url => "url",
        }
    }
}

/// One engine's result page for `query`, read in its tab of the window within `budget` of winning the engine's turn;
/// the caller warmed the window first.
///
/// A follow-up search (see `types`) types its query into the result page the tab already holds, as a person would;
/// a search with no results open in this process and no `since` types into the engine's home page instead, when it
/// has one (`Engine::home`). When typing fails or lands on another query, the same search loads the result URL
/// instead, and nothing rests.
///
/// A consent page waits a search out first: a wall never satisfies `ready_js`, so it takes the whole
/// deadline, and the cookie extension's click in the tab, which stays open, lands for the next search. Only a
/// consent page met twice in a row rests the engine.
///
/// Each run but a cancelled one appends one line to `blocks.jsonl` in the search folder, shared by every web-mcp on
/// the machine: when, the engine, its `Outcome`, `ms` (from the won turn until the outcome is known, archiving the
/// page of a block included; 0 without a turn), whether it tried typing (`typed`), the kind of block met (`block`,
/// else null), whether this process had the engine's tab open when the run won its turn (`tab`: `new` or `open`; read
/// at the start for a run with no turn), how the page loaded (`load`, a `Load`) and the process (`pid`), so block
/// rates and their causes can be counted. A block that started a rest adds `until`, the end of that rest. No query or
/// URL goes into a line. The line is written before this returns; a failed write is ignored.
///
/// # Errors
/// Why the engine is skipped: resting, busy (no turn within `QUEUE_WAIT`), cancelled while in line, a first consent
/// page, blocked (it then rests), an unrecognised page, the browser's error, the deadline or, for Google, result links that did not resolve
/// or that sit on a private address.
#[allow(clippy::too_many_lines)] // one pass from turn to page, each exit naming its outcome
pub async fn run_engine(
    ctx: &Ctx,
    e: Engine,
    query: &str,
    since: Option<Since>,
    budget: Duration,
    request: &RequestContext<RoleServer>,
) -> Result<Vec<Found>, String> {
    let session = format!("search-{}", e.name());
    let tab_now = || {
        if ctx.browser.has_tab(&session) {
            "open"
        } else {
            "new"
        }
    };
    // Read again when the turn is won: a search ahead in line may have opened the tab while this one waited.
    let mut tab = tab_now();
    // When the turn was won, whether a typed follow-up was tried, how the page loaded, the block met and the end of
    // the rest it started: the log line's `ms`, `typed`, `load`, `block` and `until`.
    let mut won: Option<Instant> = None;
    let mut tried = false;
    let mut load = Load::Url;
    let mut block: Option<Block> = None;
    let mut until: Option<Timestamp> = None;
    // The error's outcome is `None` only when cancelled: that run logs nothing.
    let got: Result<Vec<Found>, (Option<Outcome>, String)> = async {
        let fail = |o: Outcome, why: String| (Some(o), why);
        let profiles = ctx
            .profiles
            .as_ref()
            .map_err(|why| fail(Outcome::Error, why.clone()))?;
        let resting = || {
            profiles
                .resting(e.name(), Timestamp::now())
                .map(|t| fail(Outcome::Resting, format!("resting until {t}")))
        };
        if let Some(why) = resting() {
            return Err(why);
        }
        // Only the wait is raced: a turn already held ends within its budget.
        let mut last = tokio::select! {
            turn = ctx.turns.turn(e, Instant::now() + QUEUE_WAIT) => {
                turn.ok_or_else(|| fail(Outcome::Busy, "busy".into()))?
            }
            () = request.ct.cancelled() => return Err((None, "cancelled".into())),
        };
        // Starts with the turn, so a search behind others keeps all of it.
        let start = Instant::now();
        won = Some(start);
        tab = tab_now();
        let deadline = start + budget;
        // Put back only on results without `since`.
        let prev = last.take();
        // Another process may have rested it while we waited.
        if let Some(why) = resting() {
            return Err(why);
        }
        let url = e.url(query, since);
        // A follow-up types into the result page the tab holds; with no results open, an engine with a home page
        // types there.
        let from = if types(e, prev.as_deref(), query, since) {
            e.search_box().map(|sel| (sel, None))
        } else if prev.is_none() && since.is_none() && plain_query(query) {
            e.home().map(|(home, sel)| (sel, Some(home)))
        } else {
            None
        };
        let typed = match from {
            Some((sel, home)) => {
                tried = true;
                typed_page(ctx, e, &session, sel, query, home.as_ref(), deadline).await
            }
            None => None,
        };
        let (html, landed, parsed) = if let Some(page) = typed {
            load = Load::Typed;
            page
        } else {
            // The tab's first search, or typing that can't be trusted: load the result URL.
            let left = deadline.saturating_duration_since(Instant::now());
            if left < READ_MARGIN {
                return Err(fail(Outcome::Timeout, "timed out".into()));
            }
            if tried {
                load = Load::Fallback;
            }
            let run = SearchRun {
                ready_js: e.ready_js(),
            };
            let (html, landed) = match ctx
                .browser
                .render(Some(&url), &session, Some(run), left)
                .await
            {
                Ok(page) => page,
                Err(BrowserError::Timeout(_)) => {
                    return Err(fail(Outcome::Timeout, "timed out".into()));
                }
                Err(err) => return Err(fail(Outcome::Error, err.to_string())),
            };
            parse_page(e, html, landed)
                .await
                .map_err(|err| fail(Outcome::Error, err.to_string()))?
        };
        let (outcome, what) = match parsed {
            Parsed::Results(found) => {
                // The engine's page was read: a consent page is over and the tab holds this query, whatever comes
                // of its links.
                profiles.set_consent_seen(e.name(), false);
                if since.is_none() {
                    *last = Some(query.to_owned());
                }
                // Google's rows are opaque redirects: read each one's target before ranking. They are asked for on
                // the page's own host, which is private only when something other than Google served the page:
                // that gets no request, as web-mcp's public fetches keep off private addresses.
                return if e == Engine::Google {
                    if crate::archive::is_private(&landed) {
                        Err(fail(
                            Outcome::Error,
                            "its result links are on a private address".into(),
                        ))
                    } else {
                        resolve_goto(&ctx.http_public, &ctx.limits, &landed, found, deadline)
                            .await
                            .map_err(|(o, why)| fail(o, why))
                    }
                } else {
                    Ok(found)
                };
            }
            Parsed::Blocked(Block::Consent) if !profiles.consent_seen(e.name()) => {
                block = Some(Block::Consent);
                profiles.set_consent_seen(e.name(), true);
                let _ = keep_page(ctx, url, landed, html).await;
                return Err(fail(Outcome::Consent, "consent (clearing)".into()));
            }
            Parsed::Blocked(b) => {
                let end = Timestamp::now() + rest_length(b);
                (block, until) = (Some(b), Some(end));
                profiles.rest(e.name(), end);
                // After the rest, a consent page gets a fresh clearing pass.
                profiles.set_consent_seen(e.name(), false);
                match b {
                    Block::Captcha => (Outcome::Captcha, "captcha"),
                    Block::Consent => (Outcome::Blocked, "consent"),
                    Block::Interstitial | Block::ProofOfWork | Block::Refused => {
                        (Outcome::Blocked, "blocked")
                    }
                }
            }
            Parsed::Unrecognised => (Outcome::Unrecognised, "unrecognised page"),
        };
        Err(fail(
            outcome,
            format!(
                "{what} ({})",
                keep_page(ctx, url, landed, html)
                    .await
                    .unwrap_or_else(|e| e)
            ),
        ))
    }
    .await;
    let outcome = match &got {
        Ok(found) if found.is_empty() => Some(Outcome::Empty),
        Ok(_) => Some(Outcome::Ok),
        Err((outcome, _)) => *outcome,
    };
    if let Some(outcome) = outcome {
        let ms = won.map_or(0, |t| {
            u64::try_from(t.elapsed().as_millis()).unwrap_or(u64::MAX)
        });
        let mut line = json!({
            "at": Timestamp::now().to_string(),
            "engine": e.name(),
            "outcome": outcome.as_str(),
            "ms": ms,
            "typed": tried,
            "block": block.map(Block::as_str),
            "tab": tab,
            "load": load.as_str(),
            "pid": std::process::id(),
        });
        if let Some(until) = until {
            line["until"] = json!(until.to_string());
        }
        ctx.append_block_log(line).await;
    }
    got.map_err(|(_, why)| why)
}

/// Replaces each Google `/goto` row's URL with the address its redirect points to: one GET per row in rank order,
/// redirects not followed, so the `302`'s `Location` is the target. A row whose redirect isn't http(s), has no
/// `Location`, answers `404` or leads to a page of the search host itself is dropped and the walk goes on.
///
/// Google redirects only the first few links of a fresh page (2 to 4 measured on 2026-11-06, fewest right after a
/// burst) and then answers `200` with a delay page that grows with every further request. After a burst of parallel
/// requests every request got it for about 30 s (one test); this walk is one request at a time and ends at its first
/// such answer, and in one live run of six searches Google gave rows to every search after the first. How soon after
/// another search Google resolves again was not measured, so a search may resolve no link and skip Google, and the
/// next search asks again: nothing rests the engine for it, not even a `/sorry` redirect. The
/// first answer that is neither a redirect nor a `404` (that `200`, a `429`, a `5xx`), a redirect to Google's
/// `/sorry` page (`flagged`), a failed request or the deadline (the wait for the host's slot included) ends the
/// walk: the rows after it stay unresolved and are dropped, and this search asks Google for nothing more. When rows
/// were there and none resolved, that is an error, not an empty answer: `Outcome::Timeout` when a failed request or
/// the deadline ended the walk, `Outcome::Unresolved` when Google's answers did.
///
/// The Google parser keeps only rows on another host and `/goto` rows, so a row on the search host is a `/goto` link.
async fn resolve_goto(
    client: &reqwest::Client,
    limits: &HostLimits,
    page: &Url,
    found: Vec<Found>,
    deadline: Instant,
) -> Result<Vec<Found>, (Outcome, String)> {
    let had = found.len();
    let mut resolved = Vec::with_capacity(had);
    let mut walking = true;
    let mut cut = false;
    for f in found {
        if f.url.host() != page.host() {
            resolved.push(f);
            continue;
        }
        if !walking {
            continue;
        }
        // The wait for the host's slot is part of the step the deadline bounds.
        let step = async {
            let _slot = limits.acquire(&f.url).await;
            client.get(f.url.clone()).send().await
        };
        let Ok(Ok(resp)) = tokio::time::timeout_at(deadline.into(), step).await else {
            (walking, cut) = (false, true);
            continue;
        };
        if resp.status() == reqwest::StatusCode::NOT_FOUND {
            continue;
        }
        if !resp.status().is_redirection() {
            walking = false;
            continue;
        }
        let Some(target) = fetch::location(&resp, &f.url) else {
            continue;
        };
        if flagged(&target, page) {
            walking = false;
        } else if target.host() != page.host() && matches!(target.scheme(), "http" | "https") {
            resolved.push(Found { url: target, ..f });
        }
    }
    if resolved.is_empty() && had > 0 {
        let outcome = if cut {
            Outcome::Timeout
        } else {
            Outcome::Unresolved
        };
        return Err((outcome, "its result links did not resolve".into()));
    }
    Ok(resolved)
}

/// Whether a redirect's `target` is the search site's `/sorry` page (`/sorry` or `/sorry/…`), on the search host or
/// another host of its site (`ipv4.google.com/sorry/…` for `www.google.com`; not seen in this run): Google flagging
/// the client, so no result and no reason to ask again. Any other page of the site is no flag: another host of it
/// (`support.google.com`) is a result and the search host's own pages are dropped.
fn flagged(target: &Url, page: &Url) -> bool {
    let sorry = target.path() == "/sorry" || target.path().starts_with("/sorry/");
    sorry && same_site(target, page)
}

/// Whether `url` is on the search page's own site: its host, or a subdomain of the host without its `www.`
/// (`ipv4.google.com` for `www.google.com`).
fn same_site(url: &Url, page: &Url) -> bool {
    let (Some(host), Some(page)) = (url.host_str(), page.host_str()) else {
        return false;
    };
    let site = page.strip_prefix("www.").unwrap_or(page);
    host == site
        || host
            .strip_suffix(site)
            .is_some_and(|rest| rest.ends_with('.'))
}

/// The page that typing `query` into the engine's result page already open in `session`, or into its `home` page
/// opened first, lands on, parsed; `None` when the result URL must be loaded instead: the typing or the read failed,
/// or the page holds no block and is for another query (the read may have landed on a blank tab). The typing batch
/// ends `READ_MARGIN` before `deadline`, a home page's `URL_RESERVE` before it.
async fn typed_page(
    ctx: &Ctx,
    e: Engine,
    session: &str,
    search_box: &str,
    query: &str,
    home: Option<&Url>,
    deadline: Instant,
) -> Option<(String, Url, Parsed)> {
    // `None` only on clock underflow, not "no time left": `batch_once` times out at once on a past `until`.
    let until = deadline.checked_sub(if home.is_some() {
        URL_RESERVE
    } else {
        READ_MARGIN
    })?;
    let cmds = typing(search_box, query, home);
    let at = cmds.iter().position(|c| c[0] == "eval")?;
    let typed = ctx.browser.batch_once(session, &cmds, until).await.ok()?;
    let origin = typed.get(at)?["result"].as_f64()?;
    let left = deadline.saturating_duration_since(Instant::now());
    if left < READ_MARGIN {
        return None;
    }
    let ready_js = typed_ready(e.ready_js(), origin);
    let run = SearchRun {
        ready_js: &ready_js,
    };
    let (html, landed) = ctx
        .browser
        .render(None, session, Some(run), left.min(READ_MARGIN + TYPED_WAIT))
        .await
        .ok()?;
    let (html, landed, parsed) = parse_page(e, html, landed).await.ok()?;
    let ours = landed.query_pairs().any(|(k, v)| k == "q" && v == query);
    (ours || matches!(parsed, Parsed::Blocked(_))).then_some((html, landed, parsed))
}

/// Parses a result page on the blocking pool: the engines of one search run on one task (`join_all`), so a parse
/// on it would hold up the others.
async fn parse_page(
    e: Engine,
    html: String,
    landed: Url,
) -> Result<(String, Url, Parsed), tokio::task::JoinError> {
    tokio::task::spawn_blocking(move || {
        let parsed = e.parse(&html, &landed);
        (html, landed, parsed)
    })
    .await
}

/// How long a block of this kind sits its engine out: each kind's length is fixed, with no doubling.
fn rest_length(b: Block) -> Duration {
    match b {
        Block::Interstitial => Duration::from_mins(1),
        Block::ProofOfWork => Duration::from_mins(10),
        Block::Captcha | Block::Consent => Duration::from_mins(30),
        Block::Refused => Duration::from_hours(2),
    }
}

/// Whether this search types its query into the result page the engine's tab holds: the engine's last search here
/// without `since` parsed as results for another query (`prev`), there is no `since`, the engine has a search box, and the query
/// is a `plain_query`.
fn types(e: Engine, prev: Option<&str>, query: &str, since: Option<Since>) -> bool {
    prev.is_some_and(|p| p != query)
        && since.is_none()
        && e.search_box().is_some()
        && plain_query(query)
}

/// Whether a query can be typed: no control characters and no leading, trailing or doubled whitespace.
fn plain_query(query: &str) -> bool {
    !query.chars().any(char::is_control)
        && query.split_whitespace().collect::<Vec<_>>().join(" ") == query
}

/// The typing batch: open `home` and wait up to `HOME_BOX_WAIT` for its box when given, read the page's
/// `performance.timeOrigin`, click the search box `sel`, select its text, then one `press` per ASCII letter, digit
/// or space, each run of other characters inserted as text (`press` would read `+` or a leading `-` as a modifier or
/// a flag), and Enter.
fn typing(sel: &str, query: &str, home: Option<&Url>) -> Vec<Vec<String>> {
    let cmd = |c: &[&str]| c.iter().map(|s| (*s).to_owned()).collect::<Vec<_>>();
    let mut out = home.map_or_else(Vec::new, |home| {
        let wait = HOME_BOX_WAIT.as_millis().to_string();
        vec![
            cmd(&["open", home.as_str()]),
            cmd(&["wait", sel, "--timeout", &wait]),
        ]
    });
    out.extend([
        cmd(&["eval", "performance.timeOrigin"]),
        cmd(&["click", sel]),
        cmd(&["press", "Control+a"]),
    ]);
    let mut other = String::new();
    let insert = |out: &mut Vec<Vec<String>>, other: &mut String| {
        if !other.is_empty() {
            out.push(vec![
                "keyboard".to_owned(),
                "inserttext".to_owned(),
                std::mem::take(other),
            ]);
        }
    };
    for c in query.chars() {
        let key = match c {
            ' ' => "Space".to_owned(),
            c if c.is_ascii_alphanumeric() => c.to_string(),
            c => {
                other.push(c);
                continue;
            }
        };
        insert(&mut out, &mut other);
        out.push(vec!["press".to_owned(), key]);
    }
    insert(&mut out, &mut other);
    out.push(cmd(&["press", "Enter"]));
    out
}

/// The wait after typing: the engine's `ready_js`, on a new document (not the one whose `performance.timeOrigin`
/// was `origin`), so a block page ends it at once and the old page never does.
fn typed_ready(ready_js: &str, origin: f64) -> String {
    let js = ready_js.trim();
    format!("({js}) && performance.timeOrigin !== {origin}")
}

/// Archives a page that held no results, for whoever fixes the parser; returns its path for the reply, or the
/// `not archived: …` reason as the error.
pub(crate) async fn keep_page(
    ctx: &Ctx,
    url: Url,
    landed: Url,
    html: String,
) -> Result<String, String> {
    let not_archived = |e| format!("not archived: {e}");
    let archive = ctx.archives.current().map_err(not_archived)?;
    let put = archive.put(Item::Page {
        url,
        final_url: landed,
        raw: html.into_bytes(),
        raw_ext: "html",
        rendered: None,
        markdown: String::new(),
        images: Vec::new(),
        cache: false,
    });
    let kept = put.await.map_err(not_archived)?;
    Ok(archive.shown(&kept.path.with_file_name("raw.html")))
}

/// Appends each hit as a numbered block.
fn push_passages(out: &mut String, hits: &[Hit], archive: &Archive) {
    for (i, h) in hits.iter().enumerate() {
        let d = &h.doc;
        let title = d.title.split_whitespace().collect::<Vec<_>>().join(" ");
        let title = if title.is_empty() { &d.url } else { &title };
        let date = d.fetched.split('T').next().unwrap_or(&d.fetched);
        // Empty when the search record couldn't be written.
        let at = if d.path.is_empty() {
            "not archived".to_owned()
        } else {
            archive.shown(Path::new(&d.path))
        };
        let _ = write!(
            out,
            "\n\n## [{}] {title}\n{} · {at} · fetched {date}\n\n{}",
            i + 1,
            d.url,
            d.text
        );
    }
}

/// The engines' result pages, fused; the top pages fetched; then the best `max_passages` of this search's own
/// snippets and pages.
///
/// # Errors
/// When no engine can run, none answers, or there is no archive to save into.
#[allow(clippy::too_many_lines)] // one pass: engines, record, fetches, ranking, output
pub async fn web(
    ctx: &Arc<Ctx>,
    query: &str,
    max_passages: usize,
    f: &Filter,
    request: &RequestContext<RoleServer>,
) -> Result<String, SearchError> {
    let archive = ctx
        .archives
        .current()
        .map_err(|e| SearchError::Failed(e.to_string()))?;
    let asked = if f.engines.is_empty() {
        WEB.to_vec()
    } else {
        f.engines.clone()
    };
    let (mut run, mut skipped) = (Vec::new(), Vec::new());
    for &e in &asked {
        match f.since {
            Some(s) if !e.supports_since(s) => {
                skipped.push((e, format!("no {} filter", s.as_str())));
            }
            _ => run.push(e),
        }
    }
    let mut lists = Vec::new();
    if !run.is_empty() {
        // The window starts (and takes its profile slot) before the engines' deadline.
        ctx.browser
            .warm()
            .await
            .map_err(|e| SearchError::Failed(e.to_string()))?;
        let outcomes = join_all(run.iter().map(|&e| async move {
            let got = run_engine(ctx, e, query, f.since, ENGINE_DEADLINE, request).await;
            (e, got)
        }))
        .await;
        for (e, got) in outcomes {
            match got {
                Ok(list) => lists.push((e, list)),
                Err(why) => skipped.push((e, why)),
            }
        }
        skipped.sort_by_key(|(e, _)| asked.iter().position(|a| a == e));
    }
    let skipped_list = skipped
        .iter()
        .map(|(e, why)| format!("{}: {why}", e.name()))
        .collect::<Vec<_>>()
        .join(", ");
    if lists.is_empty() {
        return Err(SearchError::Failed(format!(
            "No engine answered: {skipped_list}"
        )));
    }

    let engines: Map<String, Value> = lists
        .iter()
        .map(|(e, list)| {
            let rows = list
                .iter()
                .map(|r| json!({"url": r.url.as_str(), "title": r.title, "snippet": r.snippet}))
                .collect();
            (e.name().to_owned(), Value::Array(rows))
        })
        .collect();
    let skipped_json: Map<String, Value> = skipped
        .iter()
        .map(|(e, why)| (e.name().to_owned(), json!(why)))
        .collect();
    let record = json!({"query": query, "engines": engines, "skipped": skipped_json});
    // A failed archive write must not lose the answer.
    let searched = archive
        .put(Item::Search {
            query: query.to_owned(),
            filter: f.describe(false),
            json: record.to_string(),
        })
        .await
        .ok();

    let answered = lists
        .iter()
        .map(|(e, _)| e.name())
        .collect::<Vec<_>>()
        .join(", ");
    let skipped_note = if skipped.is_empty() {
        String::new()
    } else {
        format!(" (skipped: {skipped_list})")
    };
    let now = Timestamp::now();
    let source = |count: &str| {
        format!("Source: {answered}{skipped_note} (searched {now}{count}). {UNTRUSTED}")
    };
    if lists.iter().all(|(_, l)| l.is_empty()) {
        let none = format!("No results from {answered}.");
        return Ok(guard::reply(&source, "", &none, Scan::Remove));
    }

    let fused = fuse(&lists, 60.0);
    let opts = GetOpts {
        use_browser: UseBrowser::Never,
        ..GetOpts::default()
    };
    let fetches = join_all(fused.iter().take(TOP).map(|r| async {
        // Dropping `get` on timeout leaves its own task running, so the page is still archived.
        let got =
            tokio::time::timeout(PAGE_WAIT, fetch::get(ctx, &r.url, PAGE_DEADLINE, opts)).await;
        (&r.url, got)
    }))
    .await;

    let (record_path, searched_at) =
        searched.map_or_else(Default::default, |a| (slash(&a.path), a.time));
    let mut docs: Vec<PassageDoc> = fused
        .iter()
        .flat_map(|r| {
            r.snippets.iter().map(|s| PassageDoc {
                text: s.clone(),
                url: r.url.to_string(),
                title: r.title.clone(),
                path: record_path.clone(),
                fetched: searched_at.clone(),
            })
        })
        .collect();
    let (mut slow, mut failed, mut blocked, mut checked) =
        (Vec::new(), Vec::new(), Vec::new(), Vec::new());
    for (url, got) in fetches {
        match got {
            Err(_) => slow.push(url.to_string()),
            Ok(Err(fetch::FetchError::Blocked(_))) => blocked.push(url.to_string()),
            Ok(Err(fetch::FetchError::BotCheck(host))) => checked.push((url, host)),
            Ok(Err(e)) => failed.push(format!("{url} ({e})")),
            Ok(Ok(page)) => {
                let path = slash(&page.archived.path);
                // The requested URL, so the engines' order still finds the page after a redirect.
                docs.extend(passages_of(&page, url, &path));
            }
        }
    }
    // The first pages that met a recognised bot check get one browser load each, together.
    let only = GetOpts {
        use_browser: UseBrowser::Only,
        ..GetOpts::default()
    };
    let mut tried = join_all(
        checked
            .iter()
            .take(MAX_CHECKED_PAGES)
            .map(|(url, _)| async {
                let started = Instant::now();
                let got = tokio::time::timeout(
                    CHECK_PAGE_WAIT,
                    fetch::get(ctx, url, CHECK_PAGE_WAIT, only),
                )
                .await;
                let ms = u64::try_from(started.elapsed().as_millis()).unwrap_or(u64::MAX);
                (got, ms)
            }),
    )
    .await
    .into_iter();
    let mut not_cleared = Vec::new();
    for (url, host) in checked {
        let (cleared, ms) = match tried.next() {
            Some((Ok(Ok(page)), ms)) => {
                docs.extend(passages_of(&page, url, &slash(&page.archived.path)));
                (true, ms)
            }
            Some((Ok(Err(fetch::FetchError::Blocked(_))), ms)) => {
                blocked.push(url.to_string());
                (false, ms)
            }
            Some((
                Err(_) | Ok(Err(fetch::FetchError::NotCleared(_) | fetch::FetchError::Timeout)),
                ms,
            )) => {
                not_cleared.push(url.to_string());
                (false, ms)
            }
            Some((Ok(Err(e)), ms)) => {
                // The browser's notes come in parentheses already.
                let why = e.to_string();
                failed.push(if why.starts_with('(') {
                    format!("{url} {why}")
                } else {
                    format!("{url} ({why})")
                });
                (matches!(e, fetch::FetchError::AfterCheck(_)), ms)
            }
            // Beyond `MAX_CHECKED_PAGES`: not tried.
            None => {
                not_cleared.push(url.to_string());
                (false, 0)
            }
        };
        ctx.log_check(&host, cleared, ms).await;
    }

    let url_rank: HashMap<String, usize> = fused
        .iter()
        .enumerate()
        .map(|(i, r)| (normalise(&r.url), i))
        .collect();
    let q = query.to_owned();
    let hits = tokio::task::spawn_blocking(move || {
        MemIndex::new(docs).and_then(|idx| idx.search(&q, RANKED))
    })
    .await
    .map_err(|e| SearchError::Failed(e.to_string()))?
    .map_err(|e| SearchError::Failed(format!("ranking the passages: {e}")))?;
    let hits = final_order(hits, &url_rank, max_passages);

    // Titles and result URLs come from the engines' pages: they go in the guarded body with the passages.
    let mut body = String::new();
    push_passages(&mut body, &hits, &archive);
    if hits.is_empty() {
        body.push_str("\n\nResults without passages:");
        for r in &fused {
            let _ = write!(body, "\n{} — {}", r.url, r.title);
        }
    }
    let mut notes = Vec::new();
    if !slow.is_empty() {
        notes.push(format!("Not fetched within 3 s: {}", slow.join(", ")));
    }
    if !failed.is_empty() {
        notes.push(format!(
            "Not fetched: {}\nTry those with the fetch tool, or the browser tool if the site blocks non-browser clients.",
            failed.join(", ")
        ));
    }
    if !not_cleared.is_empty() {
        notes.push(format!(
            "Not fetched, a bot check: {}",
            not_cleared.join(", ")
        ));
    }
    // Apart from `failed`: its hint must not steer a search result onto fetch, which reaches private addresses.
    if !blocked.is_empty() {
        notes.push(format!("Refused (private address): {}", blocked.join(", ")));
    }
    Ok(guard::reply(
        &source,
        body.trim_start(),
        &notes.join("\n\n"),
        Scan::Remove,
    ))
}

/// A fetched page's passages, under the URL the search asked for.
fn passages_of(page: &fetch::Fetched, url: &Url, path: &str) -> Vec<PassageDoc> {
    crate::passages::split(&page.page.markdown)
        .into_iter()
        .map(|text| PassageDoc {
            text,
            url: url.to_string(),
            title: page.page.title.clone(),
            path: path.to_owned(),
            fetched: page.archived.time.clone(),
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fetch::tests::{Seen, paths, reply, stub};

    /// A `302` to `to`, as Google answers a `/goto` link it resolves.
    fn redirect(to: &str) -> String {
        reply("302 Found", &format!("Location: {to}\r\n"), "")
    }

    /// A stub for `/goto` links that answers `replies` in order, the last repeating.
    fn goto_stub(replies: Vec<String>) -> (Url, Seen) {
        stub(replies, Duration::ZERO)
    }

    /// The `/goto?url=<name>` link on `stub`'s host.
    fn goto(stub: &Url, name: &str) -> String {
        stub.join(&format!("goto?url={name}")).unwrap().into()
    }

    /// The names a stub was asked for, in order.
    fn asked(seen: &Seen) -> Vec<String> {
        paths(seen)
            .iter()
            .filter_map(|p| p.strip_prefix("/goto?url="))
            .map(str::to_owned)
            .collect()
    }

    #[test]
    fn rests_by_kind() {
        let lengths = [
            (Block::Interstitial, Duration::from_mins(1)),
            (Block::ProofOfWork, Duration::from_mins(10)),
            (Block::Captcha, Duration::from_mins(30)),
            (Block::Consent, Duration::from_mins(30)),
            (Block::Refused, Duration::from_hours(2)),
        ];
        for (block, length) in lengths {
            assert_eq!(rest_length(block), length, "{block:?}");
        }
    }

    fn row(url: &str, title: &str) -> Found {
        Found {
            url: Url::parse(url).unwrap(),
            title: title.to_owned(),
            snippet: String::new(),
        }
    }

    /// `resolve_goto` for rows on `stub`'s host, which is also the search page's host.
    async fn resolve_by(
        stub: &Url,
        rows: Vec<Found>,
        deadline: Instant,
    ) -> Result<Vec<Found>, (Outcome, String)> {
        let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
        let client = fetch::client(false).unwrap();
        let page = stub.join("search?q=x").unwrap();
        resolve_goto(&client, &HostLimits::default(), &page, rows, deadline).await
    }

    async fn resolve(stub: &Url, rows: Vec<Found>) -> Result<Vec<Found>, (Outcome, String)> {
        resolve_by(stub, rows, Instant::now() + Duration::from_secs(10)).await
    }

    fn titles(found: &[Found]) -> Vec<&str> {
        found.iter().map(|f| f.title.as_str()).collect()
    }

    #[tokio::test]
    async fn resolve_goto_replaces_each_redirect_with_its_target() {
        // Rows: a redirect, a dead link (404), an FTP target, a plain row, a second redirect.
        let (stub, seen) = goto_stub(vec![
            redirect("https://example.org/one"),
            reply("404 Not Found", "", ""),
            redirect("ftp://example.org/file"),
            redirect("https://example.org/two"),
        ]);
        let rows = vec![
            row(&goto(&stub, "ok1"), "One"),
            row(&goto(&stub, "gone"), "Gone"),
            row(&goto(&stub, "ftp"), "Ftp"),
            row("https://other.example/x", "Plain"),
            row(&goto(&stub, "ok2"), "Two"),
        ];
        let found = resolve(&stub, rows).await.unwrap();
        let got: Vec<_> = found
            .iter()
            .map(|f| (f.title.as_str(), f.url.as_str()))
            .collect();
        assert_eq!(
            got,
            [
                ("One", "https://example.org/one"),
                ("Plain", "https://other.example/x"),
                ("Two", "https://example.org/two"),
            ]
        );
        assert_eq!(asked(&seen), ["ok1", "gone", "ftp", "ok2"]);
    }

    /// Google redirects a fresh page's first few links and then answers `200` with an interstitial, whose delay grows
    /// with every further request (measured 2026-11-06: 2 to 4 links, fewest after a burst).
    /// The rows before it resolve; none after is asked for, and a plain row after it stays.
    #[tokio::test]
    async fn resolve_goto_stops_when_google_throttles() {
        let (stub, seen) = goto_stub(vec![
            redirect("https://example.org/one"),
            reply("200 OK", "", ""),
        ]);
        let rows = vec![
            row(&goto(&stub, "ok1"), "One"),
            row(&goto(&stub, "throttled"), "Throttled"),
            row(&goto(&stub, "ok2"), "Two"),
            row("https://other.example/x", "Plain"),
        ];
        let found = resolve(&stub, rows).await.unwrap();
        assert_eq!(titles(&found), ["One", "Plain"]);
        assert_eq!(asked(&seen), ["ok1", "throttled"]);
    }

    /// Google throttling from the first row is its soft block, not a cut: `unresolved`, not `timeout`.
    #[tokio::test]
    async fn resolve_goto_throttled_from_the_start_is_unresolved() {
        let (stub, _) = goto_stub(vec![reply("200 OK", "", "")]);
        let rows = vec![
            row(&goto(&stub, "throttled"), "Throttled"),
            row(&goto(&stub, "ok2"), "Two"),
        ];
        assert_eq!(
            resolve(&stub, rows).await,
            Err((
                Outcome::Unresolved,
                "its result links did not resolve".into()
            ))
        );
    }

    /// Any answer that is not a redirect or a dead link (`404`) is Google refusing, not a bad row: the walk stops
    /// there, so a client Google has flagged is not asked about every remaining row.
    #[tokio::test]
    async fn resolve_goto_stops_when_google_refuses() {
        for status in [
            "429 Too Many Requests",
            "503 Service Unavailable",
            "403 Forbidden",
        ] {
            let (stub, seen) = goto_stub(vec![
                redirect("https://example.org/one"),
                reply(status, "", ""),
                redirect("https://example.org/two"),
            ]);
            let rows = vec![
                row(&goto(&stub, "ok1"), "One"),
                row(&goto(&stub, "refused"), "Refused"),
                row(&goto(&stub, "ok2"), "Two"),
            ];
            let found = resolve(&stub, rows).await.unwrap();
            assert_eq!(titles(&found), ["One"], "{status}");
            assert_eq!(asked(&seen), ["ok1", "refused"], "{status}");
        }
    }

    /// A redirect back to Google (its `/sorry` page, on the search host or a sibling such as `ipv4.google.com`) is
    /// Google flagging the client: it is no result, and the walk stops.
    #[tokio::test]
    async fn resolve_goto_stops_at_a_redirect_back_to_the_search_site() {
        let (stub, seen) = goto_stub(vec![
            redirect("https://example.org/one"),
            redirect("/sorry/index"),
            redirect("https://example.org/two"),
        ]);
        let rows = vec![
            row(&goto(&stub, "ok1"), "One"),
            row(&goto(&stub, "back"), "Back"),
            row(&goto(&stub, "ok2"), "Two"),
        ];
        let found = resolve(&stub, rows).await.unwrap();
        assert_eq!(titles(&found), ["One"]);
        assert_eq!(asked(&seen), ["ok1", "back"]);
    }

    /// Google sends a flagged client to a sibling host too (`ipv4.google.com/sorry/…` for `www.google.com`); it must
    /// not be ranked as a result, and the walk stops. The page is `localhost`, whose sibling is `ipv4.localhost`.
    #[tokio::test]
    async fn resolve_goto_stops_at_a_redirect_to_a_sibling_host() {
        let (stub, seen) = goto_stub(vec![
            redirect("https://example.org/one"),
            redirect("https://ipv4.localhost/sorry/index"),
            redirect("https://example.org/two"),
        ]);
        let site = Url::parse(&format!("http://localhost:{}/", stub.port().unwrap())).unwrap();
        let rows = vec![
            row(&goto(&site, "ok1"), "One"),
            row(&goto(&site, "sorry"), "Sorry"),
            row(&goto(&site, "ok2"), "Two"),
        ];
        let found = resolve(&site, rows).await.unwrap();
        assert_eq!(titles(&found), ["One"]);
        assert_eq!(asked(&seen), ["ok1", "sorry"]);
    }

    /// A result on another host of the search site (`support.google.com` for `www.google.com`) is a result, not Google
    /// flagging the client: it is kept and the walk goes on.
    #[tokio::test]
    async fn resolve_goto_keeps_a_result_on_a_sibling_host() {
        let (stub, seen) = goto_stub(vec![
            redirect("https://support.localhost/answer"),
            redirect("https://example.org/two"),
        ]);
        let site = Url::parse(&format!("http://localhost:{}/", stub.port().unwrap())).unwrap();
        let rows = vec![
            row(&goto(&site, "help"), "Help"),
            row(&goto(&site, "ok2"), "Two"),
        ];
        let found = resolve(&site, rows).await.unwrap();
        assert_eq!(titles(&found), ["Help", "Two"]);
        assert_eq!(found[0].url.as_str(), "https://support.localhost/answer");
        assert_eq!(asked(&seen), ["help", "ok2"]);
    }

    /// Only Google's `/sorry` page (`/sorry` or `/sorry/…`) on a host of the search site flags the client. A page
    /// of the search host itself is no result and its row is dropped, but the walk goes on; another site that merely
    /// ends in the search host's name (`notlocalhost`) and a path that merely starts with `/sorry` are results.
    #[tokio::test]
    async fn resolve_goto_flags_only_the_sites_sorry_page() {
        let (stub, seen) = goto_stub(vec![
            redirect("https://notlocalhost/sorry/index"),
            redirect("/chrome/"),
            redirect("https://support.localhost/sorry-moved"),
            redirect("https://example.org/last"),
        ]);
        let site = Url::parse(&format!("http://localhost:{}/", stub.port().unwrap())).unwrap();
        let rows = vec![
            row(&goto(&site, "other"), "Other"),
            row(&goto(&site, "own"), "Own"),
            row(&goto(&site, "moved"), "Moved"),
            row(&goto(&site, "last"), "Last"),
        ];
        let found = resolve(&site, rows).await.unwrap();
        assert_eq!(titles(&found), ["Other", "Moved", "Last"]);
        assert_eq!(asked(&seen), ["other", "own", "moved", "last"]);
    }

    /// With every slot of the host taken, waiting for one counts against the deadline too.
    #[tokio::test]
    async fn resolve_goto_gives_up_waiting_for_a_slot() {
        let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
        let (server, seen) = goto_stub(vec![redirect("https://example.org/one")]);
        let link = goto(&server, "waiting");
        let limits = HostLimits::default();
        let mut held = Vec::new();
        for _ in 0..4 {
            held.push(limits.acquire(&Url::parse(&link).unwrap()).await);
        }
        let client = fetch::client(false).unwrap();
        let page = server.join("search?q=x").unwrap();
        let deadline = Instant::now() + Duration::from_millis(300);
        let rows = vec![row(&link, "Waiting")];
        let run = resolve_goto(&client, &limits, &page, rows, deadline);
        let done = tokio::time::timeout(Duration::from_secs(2), run).await;
        assert!(matches!(done, Ok(Err((Outcome::Timeout, _)))), "{done:?}");
        assert_eq!(paths(&seen), Vec::<String>::new());
    }

    #[tokio::test]
    async fn resolve_goto_fails_when_no_link_resolves_but_not_on_an_empty_page() {
        let (stub, _) = goto_stub(vec![reply("404 Not Found", "", "")]);
        let rows = vec![
            row(&goto(&stub, "gone1"), "Gone"),
            row(&goto(&stub, "gone2"), "Gone"),
        ];
        assert_eq!(
            resolve(&stub, rows).await,
            Err((
                Outcome::Unresolved,
                "its result links did not resolve".into()
            ))
        );
        assert_eq!(resolve(&stub, Vec::new()).await, Ok(Vec::new()));
    }

    /// A request that fails (here: the connection closes without an answer) ends the walk like a throttle does.
    #[tokio::test]
    async fn resolve_goto_stops_when_a_request_fails() {
        let (stub, seen) = goto_stub(vec![String::new(), redirect("https://example.org/two")]);
        let rows = vec![
            row(&goto(&stub, "broken"), "Broken"),
            row(&goto(&stub, "ok2"), "Two"),
        ];
        assert_eq!(
            resolve(&stub, rows).await,
            Err((Outcome::Timeout, "its result links did not resolve".into()))
        );
        assert_eq!(asked(&seen), ["broken"]);
    }

    /// A Google that accepts the request and never answers costs the search its deadline, not more.
    #[tokio::test]
    async fn resolve_goto_gives_up_at_the_deadline() {
        let (server, _) = stub(
            vec![redirect("https://example.org/one")],
            Duration::from_secs(3),
        );
        let rows = vec![row(&goto(&server, "slow"), "Slow")];
        let t = Instant::now();
        let deadline = t + Duration::from_millis(300);
        assert_eq!(
            resolve_by(&server, rows, deadline).await,
            Err((Outcome::Timeout, "its result links did not resolve".into()))
        );
        assert!(t.elapsed() < Duration::from_secs(2), "{:?}", t.elapsed());
    }

    #[test]
    fn filter_names_the_modes_engines() {
        let e = filter(Some("github"), None, false).unwrap_err();
        assert_eq!(
            e,
            "unknown engine github; known engines: google, bing, duckduckgo, brave"
        );
        let e = filter(Some("x"), None, true).unwrap_err();
        assert_eq!(
            e,
            "unknown engine x; known engines: scholar, semanticscholar"
        );
        assert_eq!(
            filter(Some("scholar"), None, false).unwrap_err(),
            "scholar is a paper engine; use papers: true"
        );
        assert_eq!(
            filter(Some("bing"), None, true).unwrap_err(),
            "bing is a web engine; leave papers off"
        );
    }

    #[test]
    fn types_only_a_new_plain_query_without_since() {
        assert!(types(Engine::Google, Some("old"), "new query", None));
        assert!(!types(Engine::Google, None, "new", None));
        assert!(!types(Engine::Google, Some("new"), "new", None));
        assert!(!types(
            Engine::Google,
            Some("old"),
            "new",
            Some(Since::Week)
        ));
        assert!(!types(Engine::SemanticScholar, Some("old"), "new", None));
        for odd in ["a\nb", "a\tb", " a", "a ", "a  b"] {
            assert!(!types(Engine::Bing, Some("old"), odd, None), "{odd:?}");
        }
    }

    #[test]
    fn typing_presses_letters_digits_and_spaces_and_inserts_the_rest() {
        let v = |c: &[&str]| c.iter().map(|s| (*s).to_owned()).collect::<Vec<_>>();
        assert_eq!(
            typing("#b", "Ab 1+ü-x", None),
            vec![
                v(&["eval", "performance.timeOrigin"]),
                v(&["click", "#b"]),
                v(&["press", "Control+a"]),
                v(&["press", "A"]),
                v(&["press", "b"]),
                v(&["press", "Space"]),
                v(&["press", "1"]),
                v(&["keyboard", "inserttext", "+ü-"]),
                v(&["press", "x"]),
                v(&["press", "Enter"]),
            ]
        );
        // A trailing run is inserted before Enter.
        assert_eq!(
            typing("#b", "x é+", None),
            vec![
                v(&["eval", "performance.timeOrigin"]),
                v(&["click", "#b"]),
                v(&["press", "Control+a"]),
                v(&["press", "x"]),
                v(&["press", "Space"]),
                v(&["keyboard", "inserttext", "é+"]),
                v(&["press", "Enter"]),
            ]
        );
    }

    #[test]
    fn home_typing_opens_then_waits_for_the_box() {
        let v = |c: &[&str]| c.iter().map(|s| (*s).to_owned()).collect::<Vec<_>>();
        let home = Url::parse("https://duckduckgo.com/?kl=us-en").unwrap();
        assert_eq!(
            typing("#box", "a b", Some(&home)),
            vec![
                v(&["open", "https://duckduckgo.com/?kl=us-en"]),
                v(&["wait", "#box", "--timeout", "3000"]),
                v(&["eval", "performance.timeOrigin"]),
                v(&["click", "#box"]),
                v(&["press", "Control+a"]),
                v(&["press", "a"]),
                v(&["press", "Space"]),
                v(&["press", "b"]),
                v(&["press", "Enter"]),
            ]
        );
    }

    #[test]
    fn typed_ready_needs_a_new_document() {
        assert_eq!(
            typed_ready("!!(x)\n", 1234.5),
            "(!!(x)) && performance.timeOrigin !== 1234.5"
        );
    }

    #[test]
    fn filter_dedupes_and_describes() {
        let f = filter(Some(" Bing, brave ,bing,"), Some(Since::Week), false).unwrap();
        assert_eq!(f.engines, [Engine::Bing, Engine::Brave]);
        assert_eq!(f.describe(false), "web engines: bing, brave, since: week");
        assert_eq!(filter(None, None, false).unwrap().describe(false), "");
        let p = filter(Some("scholar"), None, true).unwrap();
        assert_eq!(p.describe(true), "paper engines: scholar");
    }
}
