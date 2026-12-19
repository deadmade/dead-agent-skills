//! The six engines `search` reads: their query URLs and what their result pages parse into.
//!
//! Each engine's file holds its URL, its `wait --fn` expression and its parser, written from the pages captured in
//! `tests/fixtures/engines/` (`docs/features/web-mcp-search/findings.md` has the table and what no capture covers).

mod bing;
mod brave;
mod duckduckgo;
mod google;
mod scholar;
mod semanticscholar;

use std::collections::HashSet;
use std::time::Instant;

use dom_query::Selection;
use rmcp::schemars::{self, JsonSchema};
use serde::Deserialize;
use url::Url;

/// How far back a search reaches.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize, JsonSchema)]
#[serde(rename_all = "lowercase")]
pub enum Since {
    Day,
    Week,
    Month,
    Year,
}

impl Since {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Day => "day",
            Self::Week => "week",
            Self::Month => "month",
            Self::Year => "year",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Engine {
    Google,
    Bing,
    DuckDuckGo,
    Brave,
    Scholar,
    SemanticScholar,
}

/// One result row; its position in the page is its rank.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Found {
    pub url: Url,
    pub title: String,
    pub snippet: String,
}

/// Why a page holds no results.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Block {
    Captcha,
    Consent,
    /// Google's "Verifying your request" page, which shows a Continue button after 10 s.
    Interstitial,
    /// Brave's proof-of-work check, which waits for a click on Verify.
    ProofOfWork,
    /// Google's 403 page: the client may not get the URL at all.
    Refused,
}

impl Block {
    /// The kind's name in `blocks.jsonl`.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Captcha => "captcha",
            Self::Consent => "consent",
            Self::Interstitial => "interstitial",
            Self::ProofOfWork => "proof-of-work",
            Self::Refused => "refused",
        }
    }
}

#[derive(Debug, PartialEq, Eq)]
pub enum Parsed {
    /// Empty is the engine's own no-results page.
    Results(Vec<Found>),
    Blocked(Block),
    /// Neither rows, nor a no-results page, nor a block: the markup changed, or the page isn't loaded.
    Unrecognised,
}

impl Engine {
    pub const ALL: [Engine; 6] = [
        Self::Google,
        Self::Bing,
        Self::DuckDuckGo,
        Self::Brave,
        Self::Scholar,
        Self::SemanticScholar,
    ];

    pub fn name(self) -> &'static str {
        match self {
            Self::Google => "google",
            Self::Bing => "bing",
            Self::DuckDuckGo => "duckduckgo",
            Self::Brave => "brave",
            Self::Scholar => "scholar",
            Self::SemanticScholar => "semanticscholar",
        }
    }

    pub fn from_name(name: &str) -> Option<Engine> {
        Self::ALL
            .into_iter()
            .find(|e| e.name().eq_ignore_ascii_case(name))
    }

    pub fn papers(self) -> bool {
        matches!(self, Self::Scholar | Self::SemanticScholar)
    }

    /// The `agent-browser wait --fn` expression that is true once the page shows results, no results or a block.
    /// It must not end in `;`: agent-browser 0.43.0 never finishes such a wait, so it would run out its whole timeout.
    pub fn ready_js(self) -> &'static str {
        match self {
            Self::Google => google::READY,
            Self::Bing => bing::READY,
            Self::DuckDuckGo => duckduckgo::READY,
            Self::Brave => brave::READY,
            Self::Scholar => scholar::READY,
            Self::SemanticScholar => semanticscholar::READY,
        }
    }

    /// The English result page for `query`, narrowed to `since` where the engine can.
    pub fn url(self, query: &str, since: Option<Since>) -> Url {
        match self {
            Self::Google => google::url(query, since),
            Self::Bing => bing::url(query, since),
            Self::DuckDuckGo => duckduckgo::url(query, since),
            Self::Brave => brave::url(query, since),
            Self::Scholar => scholar::url(query, since),
            Self::SemanticScholar => semanticscholar::url(query),
        }
    }

    /// The selector of the result page's search box, which a follow-up search types into; `None`: always load the
    /// URL.
    pub fn search_box(self) -> Option<&'static str> {
        match self {
            Self::Google => Some("textarea[name=q]"),
            Self::Bing => Some("#sb_form_q"),
            Self::DuckDuckGo => Some("#search_form_input"),
            Self::Brave => Some("#searchbox"),
            Self::Scholar => Some("#gs_hdr_tsi"),
            // A single-page app with no captured result page.
            Self::SemanticScholar => None,
        }
    }

    /// The home page a search with no results open in its tab types from, and the selector of its search box;
    /// `None`: that search loads the URL. `DuckDuckGo` only: its CAPTCHAs came after idle on new tabs.
    pub fn home(self) -> Option<(Url, &'static str)> {
        match self {
            Self::DuckDuckGo => Some((
                Url::parse(duckduckgo::HOME).expect("static URL"),
                duckduckgo::HOME_BOX,
            )),
            _ => None,
        }
    }

    pub fn supports_since(self, s: Since) -> bool {
        match self {
            Self::Scholar => s == Since::Year,
            Self::SemanticScholar => false,
            _ => true,
        }
    }

    /// Reads the rendered page (`page` is where the browser ended up, which resolves relative links).
    pub fn parse(self, html: &str, page: &Url) -> Parsed {
        let doc = dom_query::Document::from(html);
        match self {
            Self::Google => google::parse(&doc, page),
            Self::Bing => bing::parse(&doc, page),
            Self::DuckDuckGo => duckduckgo::parse(&doc, page),
            Self::Brave => brave::parse(&doc, page),
            Self::Scholar => scholar::parse(&doc, page),
            Self::SemanticScholar => semanticscholar::parse(&doc, page),
        }
    }
}

/// One turn per engine, indexed by its discriminant: an engine's tab serves one search at a time. Each holds the
/// engine's last query without `since` that parsed as results, in this process.
pub struct Turns([tokio::sync::Mutex<Option<String>>; Engine::ALL.len()]);

impl Turns {
    pub fn new() -> Self {
        Self(std::array::from_fn(|_| tokio::sync::Mutex::new(None)))
    }

    /// The engine's turn in this process, waited for until `until`; dropping it ends the turn. It holds the engine's
    /// last query without `since` that parsed as results, in this process.
    pub async fn turn(
        &self,
        e: Engine,
        until: Instant,
    ) -> Option<tokio::sync::MutexGuard<'_, Option<String>>> {
        tokio::time::timeout_at(until.into(), self.0[e as usize].lock())
            .await
            .ok()
    }
}

/// The text of a selection with its whitespace (non-breaking spaces and line breaks included) collapsed.
fn text(sel: &Selection) -> String {
    sel.text().split_whitespace().collect::<Vec<_>>().join(" ")
}

/// The text of the first match of `sels` inside `row`; empty when nothing matches.
fn first_text(row: &Selection, sels: &str) -> String {
    text(&row.select(sels).first())
}

/// A result row, or `None` when its link isn't http(s) or its title is empty.
fn row(page: &Url, href: &str, title: String, snippet: String) -> Option<Found> {
    let url = page.join(href.trim()).ok()?;
    (matches!(url.scheme(), "http" | "https") && !title.is_empty()).then_some(Found {
        url,
        title,
        snippet,
    })
}

/// Whether `url` is on `domain` or a subdomain of it.
fn on_domain(url: &Url, domain: &str) -> bool {
    url.host_str()
        .is_some_and(|h| h == domain || h.ends_with(&format!(".{domain}")))
}

/// The page's verdict: rows win (repeated URLs dropped, the first kept), then a block, then the engine's own
/// no-results page.
fn verdict(found: Vec<Found>, block: Option<Block>, none: bool) -> Parsed {
    let mut seen = HashSet::new();
    let found: Vec<_> = found
        .into_iter()
        .filter(|f| seen.insert(f.url.clone()))
        .collect();
    if !found.is_empty() {
        Parsed::Results(found)
    } else if let Some(b) = block {
        Parsed::Blocked(b)
    } else if none {
        Parsed::Results(Vec::new())
    } else {
        Parsed::Unrecognised
    }
}

/// `Captcha` when `sels` matches anything.
fn captcha_if(doc: &dom_query::Document, sels: &str) -> Option<Block> {
    doc.select(sels).exists().then_some(Block::Captcha)
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use super::Since::{Week, Year};
    use super::*;

    pub(super) fn url(s: &str) -> Url {
        Url::parse(s).unwrap()
    }

    /// The rows of a page that must parse: at least five, the first complete and (for web engines) off the search host `own`.
    pub(super) fn assert_results(parsed: Parsed, own: Option<&str>) -> Vec<Found> {
        let Parsed::Results(found) = parsed else {
            panic!("not results: {parsed:?}");
        };
        assert!(found.len() >= 5, "only {} rows", found.len());
        let first = &found[0];
        assert!(matches!(first.url.scheme(), "http" | "https"), "{first:?}");
        assert!(
            !first.title.is_empty() && !first.snippet.is_empty(),
            "{first:?}"
        );
        if let Some(own) = own {
            assert!(
                found.iter().all(|f| f.url.host_str() != Some(own)),
                "{found:?}"
            );
        }
        found
    }

    fn param(u: &Url, key: &str) -> Option<String> {
        u.query_pairs()
            .find(|(k, _)| k == key)
            .map(|(_, v)| v.into_owned())
    }

    #[test]
    fn empty_body_is_unrecognised() {
        for e in Engine::ALL {
            let parsed = e.parse("<html><body></body></html>", &e.url("x", None));
            assert_eq!(parsed, Parsed::Unrecognised, "{}", e.name());
        }
    }

    #[test]
    fn urls_keep_site_and_quotes() {
        let q = "\"select!\" site:docs.rs ü";
        for e in Engine::ALL {
            assert_eq!(
                param(&e.url(q, None), "q").as_deref(),
                Some(q),
                "{}",
                e.name()
            );
        }
    }

    #[test]
    fn urls_are_english() {
        let has = |e: Engine, pairs: &[(&str, &str)]| {
            let u = e.url("x", None);
            for (k, v) in pairs {
                assert_eq!(param(&u, k).as_deref(), Some(*v), "{u}");
            }
        };
        has(Engine::Google, &[("hl", "en"), ("gl", "us"), ("num", "10")]);
        has(Engine::Bing, &[("setlang", "en-US"), ("cc", "US")]);
        has(Engine::DuckDuckGo, &[("kl", "us-en"), ("ia", "web")]);
        has(Engine::Brave, &[("source", "web"), ("lang", "en")]);
        has(Engine::Scholar, &[("hl", "en")]);
        has(Engine::SemanticScholar, &[("sort", "relevance")]);
    }

    #[test]
    fn since_maps_per_engine() {
        let week = |e: Engine, k: &str| param(&e.url("x", Some(Week)), k);
        assert_eq!(week(Engine::Google, "tbs").as_deref(), Some("qdr:w"));
        assert_eq!(week(Engine::DuckDuckGo, "df").as_deref(), Some("w"));
        assert_eq!(week(Engine::Brave, "tf").as_deref(), Some("pw"));
        assert_eq!(
            week(Engine::Bing, "filters").as_deref(),
            Some("ex1:\"ez2\"")
        );
        assert!(!Engine::Scholar.supports_since(Week));
        assert!(Engine::Scholar.supports_since(Year));
        assert!(Engine::Bing.supports_since(Year));
        assert!(!Engine::SemanticScholar.supports_since(Year));
    }

    #[test]
    fn bing_year_is_a_day_range() {
        let f = param(&Engine::Bing.url("x", Some(Year)), "filters").unwrap();
        let range = f
            .strip_prefix("ex1:\"ez5_")
            .and_then(|r| r.strip_suffix('"'))
            .unwrap();
        let (from, to) = range.split_once('_').unwrap();
        assert_eq!(
            to.parse::<i64>().unwrap() - from.parse::<i64>().unwrap(),
            365
        );
    }

    #[test]
    fn scholar_year_starts_last_year() {
        let ylo = param(&Engine::Scholar.url("x", Some(Year)), "as_ylo").unwrap();
        let this_year = jiff::Timestamp::now()
            .to_zoned_datetime(jiff::tz::TimeZone::UTC)
            .year();
        assert_eq!(ylo, (this_year - 1).to_string());
    }

    #[test]
    fn repeated_urls_yield_one_row() {
        let html = r#"<div id="gs_res_ccl_mid">
            <div class="gs_r gs_or"><h3 class="gs_rt"><a href="https://a.org/p">One</a></h3></div>
            <div class="gs_r gs_or"><h3 class="gs_rt"><a href="https://a.org/p">Again</a></h3></div></div>"#;
        let Parsed::Results(found) = Engine::Scholar.parse(html, &Engine::Scholar.url("x", None))
        else {
            panic!("no rows");
        };
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].title, "One");
    }

    #[test]
    fn names_round_trip() {
        for e in Engine::ALL {
            assert_eq!(Engine::from_name(e.name()), Some(e));
            assert_eq!(Engine::from_name(&e.name().to_uppercase()), Some(e));
        }
        assert_eq!(Engine::from_name("GitHub"), None);
    }

    #[test]
    fn every_engine_waits_on_an_expression() {
        // agent-browser 0.43.0 never finishes a `wait --fn` whose expression ends in `;` (measured: `!!(true)`
        // returned in 256 ms, `!!(true);` ran out its timeout), so a trailing `;` waits out the whole budget.
        for e in Engine::ALL {
            let js = e.ready_js();
            assert!(js.starts_with("!!(") && js.ends_with(')'), "{e:?}");
            assert!(!js.trim().ends_with(';'), "{e:?}");
        }
    }

    #[test]
    fn every_engine_waits_for_the_page_to_finish_parsing() {
        // A streamed result page shows its first results before the rest has arrived.
        for e in Engine::ALL {
            let js = e.ready_js();
            assert!(
                js.starts_with("!!(\n  document.readyState !== 'loading' &&"),
                "{e:?}"
            );
        }
    }

    #[test]
    fn a_challenge_that_clears_itself_does_not_end_the_wait() {
        // Semantic Scholar's challenge container and Bing's Turnstile frame clear on their own: the wait sits them out.
        assert!(
            !Engine::SemanticScholar
                .ready_js()
                .contains("#challenge-container")
        );
        assert!(
            !Engine::Bing
                .ready_js()
                .contains("challenges.cloudflare.com")
        );
    }

    #[test]
    fn ready_ends_on_every_new_marker() {
        // Brave's check and Google's two pages need a click, so the wait must not sit them out. Google's 403 page
        // spells its apostrophe as `’`, hence `.`.
        for (e, marker) in [
            (Engine::Brave, ".captcha-wrapper"),
            (Engine::Google, "Verifying your request"),
            (Engine::Google, r"403\. That.s an error"),
            (Engine::Google, "About 0 results"),
            (Engine::SemanticScholar, "no-papers-found"),
        ] {
            assert!(e.ready_js().contains(marker), "{e:?}: {marker}");
        }
        assert!(
            !Engine::Google
                .ready_js()
                .contains("did not match any documents")
        );
    }

    /// A page captured in `tests/fixtures/engines/`.
    fn fixture(name: &str) -> String {
        let path = format!(
            "{}/tests/fixtures/engines/{name}",
            env!("CARGO_MANIFEST_DIR")
        );
        std::fs::read_to_string(path).unwrap()
    }

    #[test]
    fn search_boxes_match_one_element_in_the_fixtures() {
        for (e, file) in [
            (Engine::Google, "google.html"),
            (Engine::Bing, "bing.html"),
            (Engine::DuckDuckGo, "duckduckgo.html"),
            (Engine::Brave, "brave.html"),
            (Engine::Scholar, "scholar.html"),
        ] {
            let doc = dom_query::Document::from(fixture(file).as_str());
            assert_eq!(doc.select(e.search_box().unwrap()).length(), 1, "{file}");
        }
        assert_eq!(Engine::SemanticScholar.search_box(), None);
    }

    #[test]
    fn home_box_matches_one_element() {
        let (home, sel) = Engine::DuckDuckGo.home().unwrap();
        assert_eq!(home.as_str(), "https://duckduckgo.com/?kl=us-en");
        let doc = dom_query::Document::from(fixture("duckduckgo-home.html").as_str());
        assert_eq!(doc.select(sel).length(), 1);
        let homes: Vec<_> = Engine::ALL
            .into_iter()
            .filter(|e| e.home().is_some())
            .collect();
        assert_eq!(homes, [Engine::DuckDuckGo]);
    }

    #[test]
    fn only_scholars_are_papers() {
        let papers: Vec<_> = Engine::ALL.into_iter().filter(|e| e.papers()).collect();
        assert_eq!(papers, [Engine::Scholar, Engine::SemanticScholar]);
    }

    #[tokio::test]
    async fn turn_waits_then_gives_up() {
        let p = Turns::new();
        let held = p.turn(Engine::Scholar, Instant::now()).await.unwrap();
        let t = Instant::now();
        assert!(
            p.turn(Engine::Scholar, t + Duration::from_millis(300))
                .await
                .is_none()
        );
        assert!(t.elapsed() >= Duration::from_millis(300));
        // Another engine's turn is its own.
        assert!(p.turn(Engine::Brave, Instant::now()).await.is_some());
        let release = async {
            tokio::time::sleep(Duration::from_millis(200)).await;
            drop(held);
        };
        let (got, ()) = tokio::join!(
            p.turn(Engine::Scholar, Instant::now() + Duration::from_secs(3)),
            release
        );
        assert!(got.is_some());
    }
}
