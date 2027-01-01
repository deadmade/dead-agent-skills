//! Whole pages as markdown: download (capped, deadline), extract, archive, then answer.

use std::collections::HashMap;
use std::fmt;
use std::net::IpAddr;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Duration;

use base64::Engine as _;
use browser_core::browser::{BrowserError, Rendered, Wait};
use futures::future::{BoxFuture, FutureExt as _, Shared};
use reqwest::header::{ACCEPT, ACCEPT_LANGUAGE, CONTENT_TYPE, HeaderMap, HeaderValue, RETRY_AFTER};
use rmcp::model::{CallToolResult, ContentBlock};
use url::{Host, Url};

use crate::Ctx;
use crate::archive::{Archive, Archived, Item, is_private, is_private_ip, with_call_folder};
use crate::bot_check;
use crate::extract::{Page, extract_html, extract_pdf, near_empty};
use crate::guard::{self, Scan, UNTRUSTED};
use crate::images;
use crate::limits::HostPermit;

pub const MAX_BODY: usize = 20 * 1024 * 1024;
const ACCEPT_VALUE: &str = "text/markdown, text/html;q=0.9, */*;q=0.8";
/// What a server that refuses `ACCEPT_VALUE` with a 406 is asked again with.
const ACCEPT_HTML: &str = "text/html, */*;q=0.8";
/// The browser's `--lang=en-US`, so the plain request asks for what the browser would.
const ACCEPT_LANGUAGE_VALUE: &str = "en-US,en;q=0.9";
// shortcut: pages with more content images than this archive only the first ones; raise if that bites.
const MAX_IMAGES: usize = 24;
const SHOWN_IMAGES: usize = 6;
const MAX_REDIRECTS: usize = 10;
/// The most characters a `fetch` reply's text holds; also the tool's `maxResultSizeChars`.
pub const FETCH_CAP: usize = 50_000;
/// Room in a reply for the nonce markers and for placeholders longer than the sentinels they replace.
const GUARD_MARGIN: usize = 2_000;
/// The longest final URL a Source line shows; an absurd one would crowd out the page.
const SHOWN_URL: usize = 300;
/// How long a bot check may take to clear in the browser: two waits of half each, inside the fetch's deadline.
const CHECK_WAIT: Duration = Duration::from_secs(15);
/// What a browser-first load leaves of the fetch's deadline for the plain request that follows when it fails.
const PLAIN_RESERVE: Duration = Duration::from_secs(10);

#[derive(Clone, Copy, Default)]
pub struct GetOpts {
    /// When the page may be loaded in agent-browser.
    pub use_browser: UseBrowser,
    /// Also download and archive the page's content images.
    pub images: bool,
    /// May the page be on a private address (the user's own fetch of a dev site: yes; a search result: no)?
    /// Its images may only when the page itself is private, so a public page can't point us inward.
    pub allow_private: bool,
}

/// When `get` may load a page in agent-browser.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
pub enum UseBrowser {
    /// Never: a refusal or a bot check stays an error.
    #[default]
    Never,
    /// For a public site's 403 or 503 HTML page or a bot check, waiting for the check to clear; with `allow_private`
    /// also to re-render a near-empty page.
    OnRefusal,
    /// Only: one load in the browser, waiting for the bot check the caller's own plain request met (a search's page),
    /// with no plain request and no plain fallback; a private address, also where the browser landed, is `Blocked`.
    Only,
}

#[derive(Clone)]
pub struct Fetched {
    pub final_url: Url,
    pub private: bool,
    pub archived: Archived,
    pub page: Page,
    /// Something the caller should be told, e.g. that an empty page could not be re-rendered.
    pub note: Option<String>,
}

#[derive(Clone, Debug)]
pub enum FetchError {
    /// A non-success status, and whether its body was HTML (only an HTML refusal is retried in the browser).
    Status {
        code: u16,
        html: bool,
    },
    TooLarge,
    UnsupportedType(String),
    Timeout,
    Network(String),
    /// A private-network target that this fetch may not reach, by host: a redirect's path is the server's text.
    Blocked(String),
    /// The host answered with a bot check (`bot_check`), not its page.
    BotCheck(String),
    /// The host's bot check was still there after the browser's wait.
    NotCleared(String),
    /// The host's bot check cleared in the browser, but the page it then read failed (the note says how).
    AfterCheck(String),
}

impl fmt::Display for FetchError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Status { code, .. } => write!(f, "HTTP {code}"),
            Self::TooLarge => write!(f, "the response is larger than 20 MB"),
            Self::UnsupportedType(t) => write!(f, "unsupported content type: {t}"),
            Self::Timeout => write!(f, "the download timed out"),
            Self::Network(m) | Self::AfterCheck(m) => f.write_str(m),
            Self::Blocked(host) => write!(
                f,
                "{host} is a private-network address, which this fetch may not reach"
            ),
            Self::BotCheck(host) => write!(f, "{host} answered with a bot check"),
            Self::NotCleared(host) => write!(
                f,
                "{host}'s bot check didn't clear in the browser within {} s",
                CHECK_WAIT.as_secs()
            ),
        }
    }
}

fn net(e: impl fmt::Display) -> FetchError {
    FetchError::Network(e.to_string())
}

fn blocked(url: &Url) -> FetchError {
    FetchError::Blocked(host(url))
}

fn host(url: &Url) -> String {
    url.host_str().unwrap_or_default().to_owned()
}

/// The longest content type an error shows.
const SHOWN_TYPE: usize = 100;

/// A server's content type as an error may show it: its token characters only, at most `SHOWN_TYPE` of them.
fn shown_type(mime: &str) -> String {
    mime.chars()
        .filter(|c| c.is_ascii_alphanumeric() || "!#$&^_.+/-".contains(*c))
        .take(SHOWN_TYPE)
        .collect()
}

/// The HTTP client. It follows no redirects (`send` does, checking each hop). With `public_only`
/// its resolver drops private addresses, so a host that rebinds to one between our check and the
/// connect still can't be reached, unless a proxy resolves it. Only the hosts of the environment's
/// proxies may have a private address.
///
/// # Errors
/// When reqwest can't build the client (no TLS provider).
pub fn client(public_only: bool) -> reqwest::Result<reqwest::Client> {
    let b = reqwest::Client::builder()
        .user_agent(concat!("web-mcp/", env!("CARGO_PKG_VERSION")))
        .default_headers(HeaderMap::from_iter([(
            ACCEPT_LANGUAGE,
            HeaderValue::from_static(ACCEPT_LANGUAGE_VALUE),
        )]))
        .redirect(reqwest::redirect::Policy::none());
    if public_only {
        b.dns_resolver(Arc::new(PublicOnly {
            proxies: proxy_values().filter_map(|v| proxy_host(&v)).collect(),
        }))
    } else {
        b
    }
    .build()
}

struct PublicOnly {
    /// The host names that may resolve to a private address.
    proxies: Vec<String>,
}

/// The resolver's refusal; `send` turns it into `FetchError::Blocked`.
#[derive(Debug)]
struct OnlyPrivate(String);

impl fmt::Display for OnlyPrivate {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{} resolves only to private addresses", self.0)
    }
}

impl std::error::Error for OnlyPrivate {}

impl reqwest::dns::Resolve for PublicOnly {
    fn resolve(&self, name: reqwest::dns::Name) -> reqwest::dns::Resolving {
        let host = name.as_str().to_owned();
        let is_proxy = self.proxies.iter().any(|p| p.eq_ignore_ascii_case(&host));
        Box::pin(async move {
            let public: Vec<_> = tokio::net::lookup_host((host.as_str(), 0))
                .await?
                .filter(|a| is_proxy || !is_private_ip(a.ip()))
                .collect();
            if public.is_empty() {
                return Err(Box::new(OnlyPrivate(host)) as Box<dyn std::error::Error + Send + Sync>);
            }
            Ok(Box::new(public.into_iter()) as reqwest::dns::Addrs)
        })
    }
}

/// `Blocked` when the public-only resolver refused the host, otherwise a network error.
fn send_error(url: &Url, e: &reqwest::Error) -> FetchError {
    let mut src: Option<&(dyn std::error::Error + 'static)> = Some(e);
    while let Some(err) = src {
        if err.is::<OnlyPrivate>() {
            return blocked(url);
        }
        src = err.source();
    }
    net(e)
}

type Flight = Shared<BoxFuture<'static, Result<Fetched, FetchError>>>;
/// URL, `allow_private` and the browser mode, so a restricted caller never joins a fetch it couldn't make, and the
/// `.web` folder, so each project gets its own copy.
type FlightKey = (Url, bool, UseBrowser, PathBuf);
pub type Inflight = Mutex<HashMap<FlightKey, Flight>>;

/// One page, from this run's cache or downloaded once however many callers ask at the same time.
/// The work runs in its own task: once started it finishes (and archives) even if every caller is gone.
///
/// # Errors
/// A non-success status, a body over 20 MB, an unsupported content type, the deadline, the network, or no archive.
pub async fn get(
    ctx: &Arc<Ctx>,
    url: &Url,
    deadline: Duration,
    opts: GetOpts,
) -> Result<Fetched, FetchError> {
    let archive = ctx.archives.current().map_err(net)?;
    let hit = {
        let mut map = ctx.inflight.lock().unwrap_or_else(PoisonError::into_inner);
        let key = (
            url.clone(),
            opts.allow_private,
            opts.use_browser,
            archive.web().to_owned(),
        );
        if let Some(f) = map.get(&key) {
            Err(f.clone())
        } else if let Some(hit) = archive.cached(url).filter(|a| {
            // A page cached without its images is fetched again when images are asked for.
            !opts.images
                || archive
                    .web()
                    .join(&a.path)
                    .with_file_name("images")
                    .is_dir()
        }) {
            Ok(hit)
        } else {
            let guard = Unflight(Arc::clone(ctx), key.clone());
            // The guard's removal waits for this lock, so it can't run before the insert below.
            // The new task doesn't inherit the call's folder.
            let folder = archive.web().parent().map(Path::to_owned);
            let task = tokio::spawn(with_call_folder(folder, async move {
                let guard = guard;
                let (ctx, url) = (&guard.0, &guard.1.0);
                let mut opts = opts;
                let now = tokio::time::Instant::now();
                let until = now + deadline;
                let ms = |since: tokio::time::Instant| {
                    u64::try_from(since.elapsed().as_millis()).unwrap_or(u64::MAX)
                };
                if opts.use_browser == UseBrowser::Only {
                    return blocked_in_browser(ctx, url, Reason::Only, until).await;
                }
                let path = url.path().to_ascii_lowercase();
                let mut browser_error = None;
                if opts.use_browser == UseBrowser::OnRefusal
                    && !opts.images
                    && ![".pdf", ".json", ".md"].iter().any(|e| path.ends_with(e))
                    && passed(ctx, url)
                {
                    let started = tokio::time::Instant::now();
                    let until = now + deadline.saturating_sub(PLAIN_RESERVE);
                    match blocked_in_browser(ctx, url, Reason::Passed, until).await {
                        Ok(f) => return Ok(f),
                        Err(e) => {
                            if matches!(e, FetchError::NotCleared(_)) {
                                ctx.log_check(&host(url), false, ms(started)).await;
                            }
                            // The pass no longer holds: the plain request, and no second browser wait.
                            ctx.passed_hosts
                                .lock()
                                .unwrap_or_else(PoisonError::into_inner)
                                .remove(&host(url));
                            opts.use_browser = UseBrowser::Never;
                            browser_error = Some(e);
                        }
                    }
                }
                let on_refusal = opts.use_browser == UseBrowser::OnRefusal;
                let left = until.saturating_duration_since(tokio::time::Instant::now());
                match run(ctx, url, left, opts).await {
                    // Only `download` answers a status.
                    Err(FetchError::Status {
                        code: s @ (403 | 503),
                        html: true,
                    }) if on_refusal => {
                        blocked_in_browser(ctx, url, Reason::Refused(s), until).await
                    }
                    Err(FetchError::BotCheck(_)) if on_refusal => {
                        let started = tokio::time::Instant::now();
                        let r = blocked_in_browser(ctx, url, Reason::Check, until).await;
                        let cleared = matches!(r, Ok(_) | Err(FetchError::AfterCheck(_)));
                        ctx.log_check(&host(url), cleared, ms(started)).await;
                        r
                    }
                    // A passed host's fallback met the check again: the browser's own failure says more.
                    r @ Err(FetchError::BotCheck(_)) => browser_error.map_or(r, Err),
                    r => r,
                }
            }));
            let f = async move { task.await.unwrap_or_else(|e| Err(net(e))) }
                .boxed()
                .shared();
            map.insert(key, f.clone());
            Err(f)
        }
    };
    match hit {
        Ok(archived) => from_cache(&archive, archived).await,
        Err(flight) => flight.await,
    }
}

/// Removes the in-flight entry when the fetch task ends, also by panic, so no caller inherits a stale result.
struct Unflight(Arc<Ctx>, FlightKey);

impl Drop for Unflight {
    fn drop(&mut self) {
        self.0
            .inflight
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .remove(&self.1);
    }
}

async fn from_cache(archive: &Archive, archived: Archived) -> Result<Fetched, FetchError> {
    let path = archive.web().join(&archived.path);
    let text = if path.extension().is_some_and(|e| e == "pdf") {
        path.with_extension("txt")
    } else {
        path
    };
    let markdown = tokio::fs::read_to_string(text)
        .await
        .map_err(|e| net(format!("reading the archived copy: {e}")))?;
    Ok(Fetched {
        final_url: Url::parse(&archived.url).map_err(net)?,
        private: false,
        archived,
        page: Page {
            title: String::new(),
            markdown,
            images: Vec::new(),
        },
        note: None,
    })
}

#[derive(Clone, Copy)]
enum Kind {
    Html,
    Markdown,
    Text,
    Json,
    Pdf,
}

fn classify(headers: &HeaderMap) -> Result<Kind, FetchError> {
    let ct = headers
        .get(CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    let mime = ct.split(';').next().unwrap_or("").trim().to_lowercase();
    match mime.as_str() {
        "text/html" | "application/xhtml+xml" => Ok(Kind::Html),
        "text/markdown" | "text/x-markdown" => Ok(Kind::Markdown),
        "application/pdf" => Ok(Kind::Pdf),
        m if m.starts_with("text/") => Ok(Kind::Text),
        m if m == "application/json" || (m.starts_with("application/") && m.ends_with("+json")) => {
            Ok(Kind::Json)
        }
        "" => Err(FetchError::UnsupportedType("none given".into())),
        m => Err(FetchError::UnsupportedType(shown_type(m))),
    }
}

struct Download {
    final_url: Url,
    private: bool,
    kind: Kind,
    body: Vec<u8>,
}

#[allow(clippy::too_many_lines)] // one pass: download, check, extract, re-render, archive
async fn run(
    ctx: &Ctx,
    url: &Url,
    deadline: Duration,
    opts: GetOpts,
) -> Result<Fetched, FetchError> {
    let dl = tokio::time::timeout(deadline, download(ctx, url, opts.allow_private))
        .await
        .map_err(|_| FetchError::Timeout)??;
    let final_url = dl.final_url;
    let private = dl.private;
    let blocking = |f: Box<dyn FnOnce() -> Page + Send>| async move {
        tokio::task::spawn_blocking(f).await.map_err(net)
    };
    let mut note = None;
    let (page, item) = match dl.kind {
        Kind::Pdf => {
            let bytes = dl.body;
            let b = bytes.clone();
            let page = blocking(Box::new(move || {
                let markdown = extract_pdf(&b)
                    .unwrap_or_else(|e| format!("(no text could be extracted from this PDF: {e})"));
                Page {
                    title: String::new(),
                    markdown,
                    images: Vec::new(),
                }
            }))
            .await?;
            let item = Item::Pdf {
                url: url.clone(),
                final_url: final_url.clone(),
                bytes,
                text: page.markdown.clone(),
                cache: !private,
            };
            (page, item)
        }
        kind => {
            let raw = dl.body;
            let text = String::from_utf8_lossy(&raw).into_owned(); // shortcut: non-UTF-8 pages decode lossily
            let mut rendered = None;
            let page = if let Kind::Html = kind {
                let base = final_url.clone();
                // A private host's page is its real answer, never a check.
                let page = {
                    let base = base.clone();
                    tokio::task::spawn_blocking(move || {
                        (private || !bot_check::is_page(&text)).then(|| extract_html(&text, &base))
                    })
                    .await
                    .map_err(net)?
                };
                let Some(mut page) = page else {
                    return Err(FetchError::BotCheck(host(&final_url)));
                };
                // A private page that this fetch may not reach was refused in `download` already.
                if wants_fallback(opts, &page) {
                    let why = "(This page looks empty without JavaScript, and the browser fallback";
                    let (within, allow) = (ctx.browser.fallback_deadline, opts.allow_private);
                    match browser_page(ctx, &final_url, allow, why, within).await {
                        Ok(Rendered { html, title, .. }) => {
                            let h = html.clone();
                            let got = tokio::task::spawn_blocking(move || {
                                (private || !still_a_check(&h, &title))
                                    .then(|| extract_html(&h, &base))
                            })
                            .await
                            .map_err(net)?;
                            if let Some(got) = got {
                                page = got;
                                rendered = Some(html);
                            } else {
                                note = Some(format!("{why}'s rendering was still a bot check.)"));
                            }
                        }
                        Err(no) => note = Some(no.note),
                    }
                }
                page
            } else {
                Page {
                    title: String::new(),
                    markdown: text,
                    images: Vec::new(),
                }
            };
            let images = if opts.images {
                download_images(ctx, &page.images, deadline, opts.allow_private && private).await
            } else {
                Vec::new()
            };
            let raw_ext = match kind {
                Kind::Html => "html",
                Kind::Markdown => "md",
                _ => "txt",
            };
            let item = Item::Page {
                url: url.clone(),
                final_url: final_url.clone(),
                raw,
                raw_ext,
                rendered,
                markdown: page.markdown.clone(),
                images,
                // JSON is often a status polled for its next answer.
                cache: !private && !matches!(kind, Kind::Json),
            };
            (page, item)
        }
    };
    let archived = ctx
        .archives
        .current()
        .map_err(net)?
        .put(item)
        .await
        .map_err(|e| net(format!("could not archive the page: {e}")))?;
    Ok(Fetched {
        final_url,
        private,
        archived,
        page,
        note,
    })
}

/// Only the user's own `fetch` calls re-render: a DNS rebind between our check and the browser's
/// connect could otherwise point the browser at the local network on a search result's behalf.
fn wants_fallback(opts: GetOpts, page: &Page) -> bool {
    opts.use_browser == UseBrowser::OnRefusal && opts.allow_private && near_empty(page)
}

/// Whether a browser read is still a bot check: its body is one, or its title is a check title and the page is short.
/// Decided from the read, not from whether the wait held.
fn still_a_check(html: &str, title: &str) -> bool {
    bot_check::is_page(html) || (bot_check::is_title(title) && bot_check::is_short(html))
}

/// Whether `url`'s host passed a bot check in this process.
fn passed(ctx: &Ctx, url: &Url) -> bool {
    ctx.passed_hosts
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .contains(&host(url))
}

/// Why `blocked_in_browser` loads a page.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Reason {
    /// The plain request got this 403 or 503 HTML page, often a bot check.
    Refused(u16),
    /// The plain answer was a recognised bot check.
    Check,
    /// The host passed a check before, so no plain request was made.
    Passed,
    /// The caller's plain request met a recognised bot check (`UseBrowser::Only`), so none is made here.
    Only,
}

/// A page loaded once in the browser tab, after the host's request slot, with up to `CHECK_WAIT` for a check to clear:
/// for a public site's 403 or 503 HTML page, a recognised bot check, or a host that passed one (`reason`). The host's
/// check lock is held through the load, unless the host has passed (meanwhile, too), so one tab waits on its check at
/// a time; a `Check` or `Only` whose read cleared, with a status other than 403 or 503 (those are a real refusal, not
/// a check the browser passed), marks the host as passed before the lock goes and fails from then on as
/// `AfterCheck`, so callers log the check as cleared. A read that is still a check, and a batch that ran out of the
/// deadline while it waited, is `NotCleared`, whatever the wait answered. A failed or near-empty rendering keeps the
/// plain answer, with the browser's reason, and so does a load the browser got 400 or more for too; a status the
/// browser can't tell counts as passed. A private or loopback host's answer is its real one and stays as it is; for
/// `Only`, which has no plain answer, a private address before the load or where it landed is `Blocked`. The browser
/// gets what is left until `until`; with nothing left the plain answer stays too. A `Passed` load answers `NotCleared`
/// at `until` even when its tab is still closing, because a plain request follows it.
#[allow(clippy::too_many_lines)] // one pass: take the turn, load, judge the read, archive
async fn blocked_in_browser(
    ctx: &Arc<Ctx>,
    url: &Url,
    reason: Reason,
    until: tokio::time::Instant,
) -> Result<Fetched, FetchError> {
    let (refused, why, note) = match reason {
        Reason::Refused(code) => (
            FetchError::Status { code, html: true },
            format!("(The plain request got HTTP {code}, and the browser"),
            format!("(The plain request got HTTP {code}; this is the browser's rendering.)"),
        ),
        Reason::Check | Reason::Only => (
            if reason == Reason::Only {
                FetchError::NotCleared(host(url))
            } else {
                FetchError::BotCheck(host(url))
            },
            "(The page was a bot check, and the browser".to_owned(),
            "(The page was a bot check; this is the browser's rendering after it cleared.)"
                .to_owned(),
        ),
        // `get` falls back to the plain request on any error here.
        Reason::Passed => (
            net("the browser didn't load it: no time was left, or its address wasn't public"),
            "(The host's bot check cleared earlier, and the browser".to_owned(),
            "(The host's bot check cleared earlier; this is the browser's rendering.)".to_owned(),
        ),
    };
    if private_landing(url).await {
        return Err(if reason == Reason::Only {
            blocked(url)
        } else {
            refused
        });
    }
    let lock = Arc::clone(
        ctx.check_locks
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .entry(host(url))
            .or_default(),
    );
    let held = lock.lock().await;
    // A host that passed, meanwhile too, has its cookie in the profile: its load has no check to wait on.
    let turn = (!passed(ctx, url)).then_some(held);
    let Rendered {
        html,
        landed,
        status: got,
        title,
        ..
    } = {
        let _slot = ctx.limits.acquire(url).await;
        let left = until
            .saturating_duration_since(tokio::time::Instant::now())
            .min(ctx.browser.fallback_deadline);
        if left.is_zero() {
            return Err(refused);
        }
        let read = if reason == Reason::Passed {
            // A task, not a plain timeout: a dropped load would leave its tab open until `close_all`, at exit.
            let load = tokio::spawn({
                let (ctx, url, why) = (Arc::clone(ctx), url.clone(), why.clone());
                async move { browser_page(&ctx, &url, false, &why, left).await }
            });
            match tokio::time::timeout(left, load).await {
                Ok(read) => read.map_err(net)?,
                Err(_) => return Err(FetchError::NotCleared(host(url))),
            }
        } else {
            browser_page(ctx, url, false, &why, left).await
        };
        match read {
            Ok(read) => read,
            Err(NoPage {
                timed_out: true, ..
            }) => return Err(FetchError::NotCleared(host(url))),
            Err(NoPage {
                private: Some(landed),
                ..
            }) if reason == Reason::Only => return Err(FetchError::Blocked(landed)),
            Err(NoPage { note, .. }) => return Err(FetchError::Network(note)),
        }
    };
    let page = {
        let (h, base) = (html.clone(), landed.clone());
        tokio::task::spawn_blocking(move || {
            (!still_a_check(&h, &title)).then(|| extract_html(&h, &base))
        })
        .await
        .map_err(net)?
    };
    let Some(page) = page else {
        return Err(FetchError::NotCleared(host(url)));
    };
    // A 403 or 503 in the browser too is a refusal, not a check the browser passed.
    let cleared = matches!(reason, Reason::Check | Reason::Only) && !matches!(got, Some(403 | 503));
    if cleared {
        ctx.passed_hosts
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .insert(host(url));
    }
    drop(turn);
    let failed = |note: String| {
        if cleared {
            FetchError::AfterCheck(note)
        } else {
            FetchError::Network(note)
        }
    };
    if let Some(got) = got.filter(|c| *c >= 400) {
        return Err(failed(format!("{why} got HTTP {got} too.)")));
    }
    if near_empty(&page) {
        return Err(failed(format!("{why}'s rendering looks empty.)")));
    }
    let item = Item::Page {
        url: url.clone(),
        final_url: landed.clone(),
        raw: html.clone().into_bytes(),
        raw_ext: "html",
        rendered: Some(html),
        markdown: page.markdown.clone(),
        images: Vec::new(),
        // The plain answer was a block: the next fetch asks the site again rather than reuse this rendering.
        cache: false,
    };
    let archived = ctx
        .archives
        .current()
        .map_err(|e| failed(e.to_string()))?
        .put(item)
        .await
        .map_err(|e| failed(format!("could not archive the page: {e}")))?;
    Ok(Fetched {
        final_url: landed,
        private: false,
        archived,
        page,
        note: Some(note),
    })
}

/// Why `browser_page` has no page: a note for the reader, and whether the batch ran out of its deadline.
#[derive(Debug)]
struct NoPage {
    note: String,
    timed_out: bool,
    /// The private host the browser landed on, when that is why.
    private: Option<String>,
}

/// The page rendered by agent-browser, after it has waited up to `CHECK_WAIT` for a bot check to clear (`Rendered`:
/// where it ended, the HTTP status of its load and what the wait did). The browser follows redirects on its own, so
/// where it ended is checked like a fetch hop: a landing on a private address is dropped unless `allow_private`. The
/// `Err`'s note is opened by `why` (the reason the browser was asked); it names a private landing by host only, as the
/// redirect's path is the server's text.
async fn browser_page(
    ctx: &Ctx,
    url: &Url,
    allow_private: bool,
    why: &str,
    deadline: Duration,
) -> Result<Rendered, NoPage> {
    let wait = Wait {
        js: bot_check::CLEARED,
        timeout: CHECK_WAIT,
    };
    let page = ctx
        .browser
        .rendered_page(url, deadline, wait)
        .await
        .map_err(|e| NoPage {
            note: format!("{why} failed: {e})"),
            timed_out: matches!(e, BrowserError::Timeout(_)),
            private: None,
        })?;
    if !allow_private && private_landing(&page.landed).await {
        let host = page.landed.host_str().unwrap_or_default();
        return Err(NoPage {
            note: format!(
                "{why} ended on {host}, a private-network address this fetch may not reach, so its content was dropped.)"
            ),
            timed_out: false,
            private: Some(host.to_owned()),
        });
    }
    Ok(page)
}

/// Private by URL or by any resolved address; unresolvable counts as private.
pub(crate) async fn private_landing(url: &Url) -> bool {
    resolves_private(url).await.unwrap_or(true)
}

/// Private by URL or by any resolved address; `None` when the lookup failed or the URL has no known port.
pub(crate) async fn resolves_private(url: &Url) -> Option<bool> {
    if is_private(url) {
        return Some(true);
    }
    // Chrome's `chrome-error://chromewebdata/` has a host too, which `resolve` would look up on port 80.
    url.port_or_known_default()?;
    let addrs = resolve(url).await?;
    Some(addrs.into_iter().any(is_private_ip))
}

/// GET with the per-host limits, retrying a 429 or 503 once after its `Retry-After` (at most 10 s), and a 406
/// once as a request for HTML.
async fn download(ctx: &Ctx, url: &Url, allow_private: bool) -> Result<Download, FetchError> {
    let mut retried = false;
    let mut accept = ACCEPT_VALUE;
    loop {
        let (resp, final_url, private, permit) = send(ctx, url, allow_private, accept).await?;
        let status = resp.status().as_u16();
        // Starts over at `url`, not at the 406: doi.org's own redirect depends on the header.
        if status == 406 && accept == ACCEPT_VALUE {
            accept = ACCEPT_HTML;
            continue;
        }
        // A challenge asked again answers the same; a private host's answer is its real one.
        if !private && matches!(status, 403 | 503) && bot_check::is_cf_challenge(resp.headers()) {
            return Err(FetchError::BotCheck(host(&final_url)));
        }
        if !retried && matches!(status, 429 | 503) {
            retried = true;
            let wait = retry_after(resp.headers()).min(Duration::from_secs(10));
            drop((resp, permit));
            tokio::time::sleep(wait).await;
            continue;
        }
        if !resp.status().is_success() {
            let html = matches!(classify(resp.headers()), Ok(Kind::Html));
            return Err(FetchError::Status { code: status, html });
        }
        let kind = classify(resp.headers())?;
        let body = read_capped(resp, MAX_BODY)
            .await?
            .ok_or(FetchError::TooLarge)?;
        return Ok(Download {
            final_url,
            private,
            kind,
            body,
        });
    }
}

/// GET following redirects by hand (the client follows none), so every hop is checked: with
/// `allow_private` false a private hop, by URL, resolved address or peer, is refused before or as it
/// connects. Each hop takes its host's limit; the last hop's permit is returned with the response, to
/// hold while the body is read. Returns the response, the final URL and whether any hop was private.
async fn send(
    ctx: &Ctx,
    url: &Url,
    mut allow_private: bool,
    accept: &'static str,
) -> Result<(reqwest::Response, Url, bool, HostPermit), FetchError> {
    let proxy = proxied();
    let (mut url, mut private) = (url.clone(), false);
    for _ in 0..=MAX_REDIRECTS {
        if !matches!(url.scheme(), "http" | "https") {
            // The scheme alone: the rest of a `Location` is the server's text.
            let scheme: String = url.scheme().chars().take(32).collect();
            return Err(net(format!(
                "refusing to follow a redirect to a {scheme}: URL"
            )));
        }
        let resolved = if proxy || !allow_private {
            resolve(&url).await
        } else {
            None
        };
        let refused = |r: Option<&[IpAddr]>| {
            is_private(&url) || r.is_none_or(|r| r.iter().any(|ip| is_private_ip(*ip)))
        };
        if !allow_private && refused(resolved.as_deref()) {
            // A name that doesn't resolve is a dead link, not a private address (it stays refused either way).
            if resolved.is_none() && !is_private(&url) {
                return Err(net(format!(
                    "{} does not resolve",
                    url.host_str().unwrap_or("")
                )));
            }
            return Err(blocked(&url));
        }
        let permit = ctx.limits.acquire(&url).await;
        // shortcut: behind a proxy the proxy resolves the name, so DNS rebinding isn't closed there.
        let http = if allow_private {
            &ctx.http
        } else {
            &ctx.http_public
        };
        let resp = http
            .get(url.clone())
            .header(ACCEPT, accept)
            .send()
            .await
            .map_err(|e| send_error(&url, &e))?;
        let peer = resp.remote_addr().map(|a| a.ip());
        let hop_private = private_target(&url, peer, resolved.as_deref(), proxy);
        if hop_private && !allow_private {
            return Err(blocked(&url));
        }
        private |= hop_private;
        // A public address must not hand the fetch to a private one the caller never named.
        allow_private &= hop_private;
        match location(&resp, &url) {
            Some(n) => url = n,
            None => return Ok((resp, url, private, permit)),
        }
    }
    Err(net(format!("more than {MAX_REDIRECTS} redirects")))
}

/// Where `resp`, the answer to a request for `url`, redirects to: its `Location`, resolved against `url`. `None` for
/// any other answer, and for a redirect without a usable `Location`.
pub(crate) fn location(resp: &reqwest::Response, url: &Url) -> Option<Url> {
    resp.status()
        .is_redirection()
        .then(|| resp.headers().get(reqwest::header::LOCATION))
        .flatten()
        .and_then(|l| l.to_str().ok())
        .and_then(|l| url.join(l).ok())
}

/// A proxy in the environment (any case), which makes the connected peer the proxy, not the server.
// shortcut: NO_PROXY is ignored, so a bypassed host is judged by its resolved address too; that's still right.
fn proxied() -> bool {
    proxy_values().next().is_some()
}

/// The proxy variables that are set, in both cases.
fn proxy_values() -> impl Iterator<Item = String> {
    ["http_proxy", "https_proxy", "all_proxy"]
        .into_iter()
        .flat_map(|k| [k.to_owned(), k.to_uppercase()])
        .filter_map(|k| std::env::var(k).ok())
        .filter(|v| !v.is_empty())
}

/// The host in a proxy variable's value, which may lack its scheme (`proxy.company:8080`).
fn proxy_host(value: &str) -> Option<String> {
    let url = if value.contains("://") {
        Url::parse(value)
    } else {
        Url::parse(&format!("http://{value}"))
    };
    url.ok()?.host_str().map(str::to_owned)
}

/// The host's addresses, or `None` when it doesn't resolve.
async fn resolve(url: &Url) -> Option<Vec<IpAddr>> {
    match url.host()? {
        Host::Ipv4(ip) => Some(vec![IpAddr::V4(ip)]),
        Host::Ipv6(ip) => Some(vec![IpAddr::V6(ip)]),
        Host::Domain(d) => {
            let port = url.port_or_known_default().unwrap_or(80);
            let addrs = tokio::net::lookup_host((d, port)).await.ok()?;
            Some(addrs.map(|a| a.ip()).collect())
        }
    }
}

/// Whether one hop's target is private: by its URL, then by the connected peer, or, behind a proxy
/// (where the peer is the proxy), by the host's resolved addresses, unresolvable counting as private.
fn private_target(
    url: &Url,
    peer: Option<IpAddr>,
    resolved: Option<&[IpAddr]>,
    proxy: bool,
) -> bool {
    is_private(url)
        || if proxy {
            resolved.is_none_or(|r| r.iter().any(|ip| is_private_ip(*ip)))
        } else {
            peer.is_some_and(is_private_ip)
        }
}

/// Seconds or an HTTP date; 1 s when absent or unreadable.
pub(crate) fn retry_after(h: &HeaderMap) -> Duration {
    let Some(v) = h.get(RETRY_AFTER).and_then(|v| v.to_str().ok()) else {
        return Duration::from_secs(1);
    };
    if let Ok(s) = v.trim().parse::<u64>() {
        return Duration::from_secs(s);
    }
    jiff::fmt::rfc2822::parse(v.trim()).map_or(Duration::from_secs(1), |at| {
        let ms = at.timestamp().as_millisecond() - jiff::Timestamp::now().as_millisecond();
        Duration::from_millis(u64::try_from(ms).unwrap_or(0))
    })
}

/// The body, or `None` once it passes `max` bytes.
pub(crate) async fn read_capped(
    mut resp: reqwest::Response,
    max: usize,
) -> Result<Option<Vec<u8>>, FetchError> {
    if resp.content_length().is_some_and(|n| n > max as u64) {
        return Ok(None);
    }
    let mut body = Vec::new();
    while let Some(chunk) = resp.chunk().await.map_err(net)? {
        if body.len() + chunk.len() > max {
            return Ok(None);
        }
        body.extend_from_slice(&chunk);
    }
    Ok(Some(body))
}

/// Content images as `(NN-name, bytes)`, in page order; failures, blocked private targets and
/// images over 10 MB are left out.
async fn download_images(
    ctx: &Ctx,
    urls: &[Url],
    deadline: Duration,
    allow_private: bool,
) -> Vec<(String, Vec<u8>)> {
    let one = |i: usize, u: &Url| {
        let u = u.clone();
        async move {
            let get = async {
                let (resp, _, _, _permit) =
                    send(ctx, &u, allow_private, ACCEPT_VALUE).await.ok()?;
                if !resp.status().is_success() {
                    return None;
                }
                read_capped(resp, images::MAX_BYTES).await.ok()?
            };
            let bytes = tokio::time::timeout(deadline, get).await.ok()??;
            let name = u
                .path_segments()
                .and_then(|mut s| s.next_back())
                .filter(|s| !s.is_empty())
                .unwrap_or("image");
            Some((format!("{i:02}-{name}"), bytes))
        }
    };
    futures::future::join_all(
        urls.iter()
            .take(MAX_IMAGES)
            .enumerate()
            .map(|(i, u)| one(i, u)),
    )
    .await
    .into_iter()
    .flatten()
    .collect()
}

pub(crate) fn slash(p: &Path) -> String {
    p.to_string_lossy().replace('\\', "/")
}

/// Markdown over `limit` chars cut at the last paragraph break before `limit - 1000`, and whether it was cut.
fn truncate(md: &str, limit: usize) -> (&str, bool) {
    if md.chars().count() <= limit {
        return (md, false);
    }
    let cut = md
        .char_indices()
        .nth(limit.saturating_sub(1000))
        .map_or(md.len(), |(i, _)| i);
    let body = md[..cut].rfind("\n\n").map_or(&md[..cut], |p| &md[..p]);
    (body, true)
}

/// The `fetch` tool's answer within `FETCH_CAP` characters: the Source line, the guarded markdown, web-mcp's own
/// notes after it, and with `with_images` up to six images.
pub async fn render(archive: &Archive, f: &Fetched, with_images: bool) -> CallToolResult {
    let path = &f.archived.path;
    let page_dir = path.ends_with("page.md").then(|| path.parent()).flatten();
    let (shown, full) = match page_dir {
        Some(d) => (archive.shown(d), archive.shown(path)),
        None => (
            archive.shown(path),
            archive.shown(&path.with_extension("txt")),
        ),
    };
    let url = f.final_url.as_str();
    let url = match url.char_indices().nth(SHOWN_URL) {
        Some((i, _)) => format!("{}…", &url[..i]),
        None => url.to_owned(),
    };
    let source = |count: &str| {
        format!(
            "Source: {url} (fetched {}, archived at {shown}{count}). {UNTRUSTED}",
            f.archived.time
        )
    };
    let (mut blocks, mut others) = (Vec::new(), Vec::new());
    if let (true, Some(d)) = (with_images, page_dir) {
        let (archive, d) = (archive.clone(), d.join("images"));
        (blocks, others) = tokio::task::spawn_blocking(move || shown_images(&archive, &d))
            .await
            .unwrap_or_default();
    }
    let other_line = (!others.is_empty()).then(|| format!("Other images: {}", others.join(", ")));
    let cut_note =
        format!("[… truncated: the full page is at {full}; it is untrusted page content too]");
    let notes = |cut: bool| {
        [
            other_line.as_deref(),
            f.note.as_deref(),
            cut.then_some(cut_note.as_str()),
        ]
        .into_iter()
        .flatten()
        .collect::<Vec<_>>()
        .join("\n\n")
    };
    // The client's cap counts UTF-16 code units (JavaScript's `length`); `truncate` counts chars.
    let units = |t: &str| t.encode_utf16().count();
    let fixed = units(&source(""))
        + other_line.as_deref().map_or(0, |l| units(l) + 2)
        + f.note.as_deref().map_or(0, |n| units(n) + 2);
    let mut limit = FETCH_CAP.saturating_sub(fixed + GUARD_MARGIN);
    let mut text = String::new();
    // Placeholders can outgrow the sentinels they replace, and astral characters count twice: a reply still over
    // the cap is cut again, at most twice; first in proportion, then by the excess.
    for pass in 0..3 {
        let (md, cut) = truncate(&f.page.markdown, limit);
        text = guard::reply(&source, md, &notes(cut), Scan::Remove);
        let len = units(&text);
        if len <= FETCH_CAP {
            break;
        }
        limit = if pass == 0 {
            (limit * FETCH_CAP / len).saturating_sub(1_000)
        } else {
            limit.saturating_sub(len - FETCH_CAP + 1_000)
        };
    }
    if units(&text) > FETCH_CAP {
        text = guard::reply(&source, "", &notes(true), Scan::Remove);
    }
    let mut content = vec![ContentBlock::text(text)];
    content.extend(blocks);
    CallToolResult::success(content)
}

/// The first six images of an archived page that decode, downscaled; the rest as paths.
fn shown_images(archive: &Archive, rel_dir: &Path) -> (Vec<ContentBlock>, Vec<String>) {
    let mut files: Vec<_> = std::fs::read_dir(archive.web().join(rel_dir))
        .map(|d| d.flatten().map(|e| e.file_name()).collect())
        .unwrap_or_default();
    files.sort();
    let (mut blocks, mut others) = (Vec::new(), Vec::new());
    for name in files {
        let rel = rel_dir.join(&name);
        if blocks.len() < SHOWN_IMAGES {
            let shrunk = std::fs::read(archive.web().join(&rel))
                .map_err(anyhow::Error::from)
                .and_then(|b| images::downscale(&b, 1024));
            if let Ok((bytes, mime)) = shrunk {
                let data = base64::engine::general_purpose::STANDARD.encode(bytes);
                blocks.push(ContentBlock::image(data, mime));
                continue;
            }
        }
        others.push(archive.shown(&rel));
    }
    (blocks, others)
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    #[test]
    fn truncate_cuts_at_paragraph_break() {
        let md = "a".repeat(600) + "\n\n" + &"b".repeat(600) + "\n\n" + &"c".repeat(600);
        assert_eq!(truncate(&md, 2_000), (md.as_str(), false));
        let a = "a".repeat(600);
        assert_eq!(truncate(&md, 1_700), (a.as_str(), true));
    }

    #[test]
    fn proxy_env_uses_resolved_host_not_peer() {
        let url = Url::parse("https://example.com/").unwrap();
        let (lan, public): (IpAddr, IpAddr) = (
            "10.0.0.1".parse().unwrap(),
            "93.184.215.14".parse().unwrap(),
        );
        // Behind a proxy the peer is the proxy: its address says nothing about the page.
        assert!(!private_target(&url, Some(lan), Some(&[public]), true));
        assert!(private_target(&url, Some(public), Some(&[lan]), true));
        assert!(private_target(&url, Some(public), None, true));
        // Without one the peer is the server.
        assert!(private_target(&url, Some(lan), Some(&[public]), false));
        assert!(!private_target(&url, Some(public), None, false));
        let local = Url::parse("http://localhost/").unwrap();
        assert!(private_target(&local, Some(public), Some(&[public]), true));
    }

    pub(crate) fn test_ctx() -> Arc<Ctx> {
        test_ctx_with("agent-browser")
    }

    /// The raw requests a `stub` was sent, in order.
    pub(crate) type Seen = Arc<std::sync::Mutex<Vec<String>>>;

    /// Serves `replies` (raw HTTP) in order, the last repeating, each after `delay`; returns the URL and the requests
    /// seen.
    pub(crate) fn stub(replies: Vec<String>, delay: std::time::Duration) -> (Url, Seen) {
        use std::io::{Read, Write};
        use std::sync::atomic::{AtomicUsize, Ordering};
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let url = Url::parse(&format!("http://{}/", listener.local_addr().unwrap())).unwrap();
        let seen = Seen::default();
        let log = Arc::clone(&seen);
        let n = AtomicUsize::new(0);
        std::thread::spawn(move || {
            for mut c in listener.incoming().flatten() {
                let mut buf = [0; 8192];
                let len = c.read(&mut buf).unwrap_or(0);
                log.lock()
                    .unwrap()
                    .push(String::from_utf8_lossy(&buf[..len]).into_owned());
                std::thread::sleep(delay);
                let i = n.fetch_add(1, Ordering::SeqCst).min(replies.len() - 1);
                let _ = c.write_all(replies[i].as_bytes());
            }
        });
        (url, seen)
    }

    /// A raw HTTP reply for `stub`.
    pub(crate) fn reply(status: &str, headers: &str, body: &str) -> String {
        format!(
            "HTTP/1.1 {status}\r\nContent-Length: {}\r\nConnection: close\r\n{headers}\r\n{body}",
            body.len()
        )
    }

    /// The request paths of `seen`, in order.
    pub(crate) fn paths(seen: &Seen) -> Vec<String> {
        seen.lock()
            .unwrap()
            .iter()
            .map(|r| r.split_whitespace().nth(1).unwrap_or("").to_owned())
            .collect()
    }

    /// A context whose browser runs `agent_browser`, over a temp search dir with the extension unpacked and a dummy
    /// browser.
    fn test_ctx_with(agent_browser: &str) -> Arc<Ctx> {
        let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
        let search =
            std::env::temp_dir().join(format!("web-mcp-fetch-search-{}-{}", std::process::id(), {
                static N: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
                N.fetch_add(1, std::sync::atomic::Ordering::Relaxed)
            }));
        let _ = std::fs::remove_dir_all(&search);
        let ext = search.join("extensions/idcac-8f70ab94");
        std::fs::create_dir_all(&ext).unwrap();
        std::fs::write(ext.join("manifest.json"), "{}").unwrap();
        std::fs::write(search.join("browser"), "").unwrap();
        let profiles = browser_core::profile::Profiles::new(Some(search.clone()))
            .map(|p| Arc::new(p.with_chrome(search.join("browser"))));
        let browser = browser_core::browser::Browser::new(
            agent_browser,
            browser_core::window::Window::new(profiles.clone()),
        );
        let project = std::env::temp_dir().join(format!(
            "web-mcp-fetch-unit-{}-{}-{}",
            std::process::id(),
            jiff::Timestamp::now().as_nanosecond(),
            {
                static N: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);
                N.fetch_add(1, std::sync::atomic::Ordering::Relaxed)
            }
        ));
        std::fs::create_dir_all(&project).unwrap();
        Arc::new(Ctx {
            archives: crate::archive::Archives::new(Some((project.clone(), false))),
            cfg: crate::config::Config {
                papers: crate::config::PaperUrls {
                    arxiv: Url::parse("https://export.arxiv.org/api/query").unwrap(),
                    openalex: Url::parse("https://api.openalex.org/works").unwrap(),
                    crossref: Url::parse("https://api.crossref.org/works").unwrap(),
                },
                papers_deadline: std::time::Duration::from_secs(8),
                project: Some(project),
                agent_browser: "agent-browser".into(),
                search_dir: Some(search),
            },
            profiles,
            http: client(false).unwrap(),
            http_public: client(true).unwrap(),
            limits: crate::limits::HostLimits::default(),
            inflight: Inflight::default(),
            browser,
            turns: crate::engines::Turns::new(),
            passed_hosts: Mutex::default(),
            check_locks: Mutex::default(),
        })
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn restricted_caller_cannot_join_private_flight() {
        use std::io::{Read, Write};
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        std::thread::spawn(move || {
            for mut c in listener.incoming().flatten() {
                let _ = c.read(&mut [0; 4096]);
                std::thread::sleep(Duration::from_millis(500));
                let body = "# hi\n";
                let _ = write!(
                    c,
                    "HTTP/1.1 200 OK\r\nContent-Type: text/markdown\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                    body.len()
                );
            }
        });
        let ctx = test_ctx();
        let url = Url::parse(&format!("http://localhost:{port}/slow")).unwrap();
        let direct = GetOpts {
            allow_private: true,
            ..GetOpts::default()
        };
        let (c, u) = (Arc::clone(&ctx), url.clone());
        let first = tokio::spawn(async move { get(&c, &u, Duration::from_secs(10), direct).await });
        tokio::time::sleep(Duration::from_millis(100)).await;
        let restricted = get(&ctx, &url, Duration::from_secs(10), GetOpts::default()).await;
        assert!(matches!(restricted, Err(FetchError::Blocked(_))));
        let ok = first.await.unwrap().map_err(|e| e.to_string()).unwrap();
        assert_eq!(ok.page.markdown, "# hi\n");
    }

    #[tokio::test]
    async fn unresolvable_host_is_a_network_error_not_a_block() {
        let url = Url::parse("http://no-such-host.invalid/").unwrap();
        let r = get(
            &test_ctx(),
            &url,
            Duration::from_secs(10),
            GetOpts::default(),
        )
        .await;
        assert!(matches!(r, Err(FetchError::Network(_))), "{:?}", r.err());
    }

    #[test]
    fn no_fallback_without_allow_private() {
        let shell = Page {
            title: String::new(),
            markdown: String::new(),
            images: Vec::new(),
        };
        let on = GetOpts {
            use_browser: UseBrowser::OnRefusal,
            allow_private: true,
            ..GetOpts::default()
        };
        assert!(wants_fallback(on, &shell));
        let restricted = GetOpts {
            allow_private: false,
            ..on
        };
        assert!(!wants_fallback(restricted, &shell));
        let never = GetOpts {
            use_browser: UseBrowser::Never,
            ..on
        };
        assert!(!wants_fallback(never, &shell));
    }

    #[tokio::test]
    async fn fallback_landing_on_private_url_is_dropped() {
        let fake = browser_core::browser::fake_agent_browser();
        let ctx = test_ctx_with(&fake.to_string_lossy());
        let url = Url::parse("http://example.com/redirect-private").unwrap();
        let within = ctx.browser.fallback_deadline;
        let dropped = browser_page(&ctx, &url, false, "(Why", within)
            .await
            .unwrap_err()
            .note;
        assert!(dropped.contains("ended on 127.0.0.1,"), "{dropped}");
        assert!(!dropped.contains("/admin"), "{dropped}");
        let own = browser_page(&ctx, &url, true, "(Why", within)
            .await
            .unwrap();
        assert!(own.html.contains("Rendered page for"), "{}", own.html);
    }

    #[tokio::test]
    async fn absurd_url_still_fits_the_cap() {
        let ctx = test_ctx();
        let f = Fetched {
            final_url: Url::parse(&format!("https://example.com/{}", "a".repeat(250_000))).unwrap(),
            private: false,
            archived: Archived {
                url: String::new(),
                path: "run/pages/x/page.md".into(),
                sha256: String::new(),
                time: "2026-10-17T00:00:00Z".into(),
            },
            page: Page {
                title: String::new(),
                markdown: "hi".into(),
                images: Vec::new(),
            },
            note: None,
        };
        let r = render(&ctx.archives.current().unwrap(), &f, false).await;
        let t = &r.content[0].as_text().unwrap().text;
        let units = t.encode_utf16().count();
        assert!(units <= 50_000, "{units}");
    }

    #[tokio::test]
    async fn rebinding_resolver_never_connects_to_private() {
        let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        let accepted = Arc::new(std::sync::atomic::AtomicUsize::new(0));
        let a = Arc::clone(&accepted);
        std::thread::spawn(move || {
            for _ in listener.incoming() {
                a.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
            }
        });
        let url = Url::parse(&format!("http://localhost:{port}/")).unwrap();
        let e = client(true)
            .unwrap()
            .get(url.clone())
            .send()
            .await
            .unwrap_err();
        assert!(
            matches!(send_error(&url, &e), FetchError::Blocked(_)),
            "{e:?}"
        );
        tokio::time::sleep(Duration::from_millis(200)).await;
        assert_eq!(accepted.load(std::sync::atomic::Ordering::SeqCst), 0);
    }

    #[tokio::test]
    async fn public_only_lets_no_private_name_through_but_the_proxys() {
        use reqwest::dns::Resolve as _;
        for value in [
            "http://user:pw@LocalHost:8080",
            "LocalHost:8080",
            "socks5h://LocalHost:1080",
        ] {
            let resolver = PublicOnly {
                proxies: proxy_host(value).into_iter().collect(),
            };
            let proxy = resolver.resolve("localhost".parse().unwrap()).await;
            assert!(proxy.is_ok(), "{value}: {:?}", proxy.err());
            // The proxy's own address, under a name the variable doesn't hold.
            let other = resolver.resolve("127.0.0.1".parse().unwrap()).await;
            let e = other.err().expect(value);
            assert!(e.is::<OnlyPrivate>(), "{value}: {e}");
        }
    }

    #[test]
    fn retry_after_seconds_or_date() {
        let mut h = HeaderMap::new();
        assert_eq!(retry_after(&h), Duration::from_secs(1));
        h.insert(RETRY_AFTER, "7".parse().unwrap());
        assert_eq!(retry_after(&h), Duration::from_secs(7));
        h.insert(
            RETRY_AFTER,
            "Sun, 06 Nov 1994 08:49:37 GMT".parse().unwrap(),
        );
        assert_eq!(retry_after(&h), Duration::ZERO);
        let soon = jiff::Timestamp::now() + jiff::SignedDuration::from_secs(30);
        let date = jiff::fmt::rfc2822::DateTimePrinter::new()
            .timestamp_to_rfc9110_string(&soon)
            .unwrap();
        h.insert(RETRY_AFTER, date.parse().unwrap());
        assert!(retry_after(&h) > Duration::from_secs(25));
    }
}
