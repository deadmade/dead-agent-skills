//! Semantic Scholar: `/paper/<id>` rows. The rows are checked against a result page captured on 2026-12-24
//! (`semanticscholar.html`); no result in it carries `data-test-id="search-result"`, only `.cl-paper-row`. The former
//! stays as a fallback for a view the capture doesn't show. The challenge markers (both stages) are checked against
//! fixtures too.

use dom_query::{Document, Selection};
use url::Url;

use super::{Parsed, captcha_if, first_text, row, text, verdict};

pub(super) const READY: &str = r#"!!(
  document.readyState !== 'loading' &&
  document.body &&
  (document.querySelector('[data-test-id="search-result"], .cl-paper-row') ||
    document.querySelector('[data-test-id="no-papers-found"]') ||
    document.querySelector('#captcha-container') ||
    document.title === 'Human Verification')
)"#;

pub(super) fn url(query: &str) -> Url {
    Url::parse_with_params(
        "https://www.semanticscholar.org/search",
        [("q", query), ("sort", "relevance")],
    )
    .expect("static URL")
}

/// The abstract without its "Expand" button, or else the TLDR (the site's own summary) marked as such.
fn abstract_or_tldr(r: &Selection) -> String {
    let abs = r
        .select(".cl-paper-abstract, [data-test-id=\"abstract-text\"]")
        .first();
    let label = text(&abs.select("button"));
    let body = text(&abs);
    let body = body
        .strip_suffix(label.as_str())
        .unwrap_or(&body)
        .trim_end();
    if !body.is_empty() {
        return body.to_string();
    }
    match first_text(r, ".tldr-abstract-replacement > span").as_str() {
        "" => String::new(),
        tldr => format!("TLDR: {tldr}"),
    }
}

pub(super) fn parse(doc: &Document, page: &Url) -> Parsed {
    let found = doc
        .select("[data-test-id=\"search-result\"], .cl-paper-row")
        .iter()
        .filter_map(|r| {
            let a = r
                .select("a[href^=\"/paper/\"], a[href^=\"https://www.semanticscholar.org/paper/\"]")
                .first();
            let snippet = abstract_or_tldr(&r);
            row(page, &a.attr("href")?, text(&a), snippet)
        })
        .collect();
    let block = captcha_if(doc, "#captcha-container, #challenge-container").or_else(|| {
        (text(&doc.select("title")) == "Human Verification").then_some(super::Block::Captcha)
    });
    let none = doc.select("[data-test-id=\"no-papers-found\"]").exists();
    verdict(found, block, none)
}

#[cfg(test)]
mod tests {
    use super::super::tests::{assert_results, url};
    use super::super::{Block, Engine, Parsed};

    const PAGE: &str = include_str!("../../tests/fixtures/engines/semanticscholar.html");
    const CAPTCHA: &str = include_str!("../../tests/fixtures/engines/semanticscholar-captcha.html");
    const NOSCRIPT: &str =
        include_str!("../../tests/fixtures/engines/semanticscholar-captcha-noscript.html");
    const NONE: &str = include_str!("../../tests/fixtures/engines/semanticscholar-none.html");

    fn page() -> url::Url {
        url("https://www.semanticscholar.org/search?q=x")
    }

    #[test]
    fn semanticscholar_parses_fixture() {
        let found = assert_results(Engine::SemanticScholar.parse(PAGE, &page()), None);
        assert_eq!(found.len(), 10);
        assert!(
            found
                .iter()
                .all(|f| f.url.path().starts_with("/paper/") && !f.snippet.is_empty()),
            "{found:?}"
        );
        assert!(
            found.iter().all(|f| !f.snippet.ends_with("Expand")),
            "{found:?}"
        );
        assert!(
            found.iter().all(|f| !f.snippet.starts_with("TLDR: TLDR")),
            "{found:?}"
        );
        assert_eq!(
            found
                .iter()
                .filter(|f| f.snippet.starts_with("TLDR: "))
                .count(),
            4
        );
        assert_eq!(
            found[0].title,
            "Clans, Guilds, and Markets: Apprenticeship Institutions and Growth in the Pre-Industrial Economy"
        );
    }

    #[test]
    fn no_papers_found_is_empty() {
        assert_eq!(
            Engine::SemanticScholar.parse(NONE, &page()),
            Parsed::Results(vec![])
        );
    }

    #[test]
    fn rows_win_over_no_papers_found() {
        let html = r#"<h1 data-test-id="no-papers-found">No Papers Found</h1>
            <div data-test-id="search-result"><a href="/paper/abc123">No Papers Found</a></div>"#;
        let Parsed::Results(found) = Engine::SemanticScholar.parse(html, &page()) else {
            panic!("no rows");
        };
        assert_eq!(found.len(), 1);
    }

    #[test]
    fn semanticscholar_keeps_paper_pages() {
        let html = r#"<div data-test-id="search-result"><a href="/paper/abc123">A paper</a>
            <div class="cl-paper-abstract">About it</div></div>
            <div data-test-id="search-result"><a href="/author/9">Someone</a></div>
            <div data-test-id="search-result"><a href="https://www.semanticscholar.org/paper/def456">Another</a></div>"#;
        let Parsed::Results(found) = Engine::SemanticScholar.parse(html, &page()) else {
            panic!("no rows");
        };
        assert_eq!(found.len(), 2);
        assert_eq!(
            found[1].url.as_str(),
            "https://www.semanticscholar.org/paper/def456"
        );
        assert_eq!(
            found[0].url.as_str(),
            "https://www.semanticscholar.org/paper/abc123"
        );
        assert_eq!(found[0].snippet, "About it");
    }

    #[test]
    fn semanticscholar_both_challenge_stages_are_captchas() {
        for html in [CAPTCHA, NOSCRIPT] {
            assert_eq!(
                Engine::SemanticScholar.parse(html, &page()),
                Parsed::Blocked(Block::Captcha)
            );
        }
    }
}
