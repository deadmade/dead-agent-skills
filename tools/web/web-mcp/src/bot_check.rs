//! What a bot check looks like to `fetch`. `rows` uses `CLEARED` alone, to wait while a page has a check title.

use reqwest::header::HeaderMap;

/// A `wait --fn` expression that is true once the document is parsed and its title is none of the known check titles.
/// It leaves out Cloudflare's `window._cf_chl_opt`: a page Cloudflare has cleared keeps it set. It starts `!!(` and
/// doesn't end in `;`: agent-browser never finishes a wait whose expression does.
pub const CLEARED: &str = r#"!!(
  document.readyState !== 'loading' &&
  !["Just a moment...", "Making sure you're not a bot!", "Checking your browser", "Verifying your browser"]
    .includes(document.title.trim())
)"#;

/// The titles of known bot checks: Cloudflare's, Anubis's and the generic ones. `CLEARED` names each.
pub const TITLES: [&str; 4] = [
    "Just a moment...",
    "Making sure you're not a bot!",
    "Checking your browser",
    "Verifying your browser",
];

/// Below this many characters of whitespace-collapsed body text a page is short enough for its title to say it is a
/// check: an ordinary article titled "Just a moment..." has more.
pub const SHORT_PAGE_CHARS: usize = 2_000;

/// Whether `title`, surrounding whitespace ignored, is a known check title.
pub fn is_title(title: &str) -> bool {
    TITLES.contains(&title.trim())
}

/// Whether `html` is a bot check: an executable `<script>` assigns `_cf_chl_opt` (Cloudflare), or the page is short
/// and its `<title>` (in the head or the body) is a check title or its text says "Verify you are human". Widget scripts
/// (Turnstile, reCAPTCHA, `challenge-platform`) are no marker: they sit on ordinary pages.
pub fn is_page(html: &str) -> bool {
    let doc = dom_query::Document::from(html);
    // A data script (`__NEXT_DATA__`, JSON-LD) carries the page's text and runs nothing.
    let runs = |t: Option<&str>| {
        t.is_none_or(|t| {
            let t = t.trim().to_ascii_lowercase();
            t.is_empty() || t == "module" || t.ends_with("javascript") || t.ends_with("ecmascript")
        })
    };
    if doc
        .select("script")
        .iter()
        .any(|s| runs(s.attr("type").as_deref()) && assigns_cf_chl_opt(&s.text()))
    {
        return true;
    }
    let titled = doc.select("title").iter().any(|t| is_title(&t.text()));
    let text = shown_text(&doc);
    text.chars().count() < SHORT_PAGE_CHARS && (titled || text.contains("Verify you are human"))
}

/// Whether `html`'s body has fewer than `SHORT_PAGE_CHARS` characters of whitespace-collapsed text.
pub fn is_short(html: &str) -> bool {
    shown_text(&dom_query::Document::from(html)).chars().count() < SHORT_PAGE_CHARS
}

/// Whether Cloudflare's headers say the answer is a challenge (`cf-mitigated: challenge`, any case).
pub fn is_cf_challenge(headers: &HeaderMap) -> bool {
    headers
        .get("cf-mitigated")
        .and_then(|v| v.to_str().ok())
        .is_some_and(|v| v.trim().eq_ignore_ascii_case("challenge"))
}

/// Whether the script `js` assigns `_cf_chl_opt` outside a string literal: a quote of it in a string (a Next.js
/// `self.__next_f.push([1,"…"])` payload) assigns nothing.
fn assigns_cf_chl_opt(js: &str) -> bool {
    let (mut quote, mut escaped) = (None, false);
    for (i, c) in js.char_indices() {
        match quote {
            Some(_) if escaped => escaped = false,
            Some(_) if c == '\\' => escaped = true,
            Some(q) if c == q => quote = None,
            Some(_) => {}
            None if matches!(c, '\'' | '"' | '`') => quote = Some(c),
            None => {
                if let Some(rest) = js[i..].strip_prefix("_cf_chl_opt") {
                    let rest = rest.trim_start();
                    if rest.starts_with('=') && !rest.starts_with("==") {
                        return true;
                    }
                }
            }
        }
    }
    false
}

/// The body's text a reader sees, whitespace collapsed: scripts, styles and templates left out.
fn shown_text(doc: &dom_query::Document) -> String {
    doc.select("script, style, template").remove();
    doc.select("body")
        .text()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A page titled `title` whose body is `body`.
    fn page(title: &str, body: &str) -> String {
        format!(
            "<!doctype html><html><head><title>{title}</title></head><body>{body}</body></html>"
        )
    }

    /// About `chars` characters of ordinary article text.
    fn article(chars: usize) -> String {
        let para = format!(
            "<p>{}</p>",
            "An ordinary sentence of the article. ".repeat(10)
        );
        para.repeat(chars / 370 + 1)
    }

    #[test]
    fn cleared_is_a_wait_expression() {
        let start = "!!(\n  document.readyState !== 'loading' &&";
        assert!(CLEARED.starts_with(start), "{CLEARED}");
        // agent-browser never finishes a `wait --fn` whose expression ends in `;`.
        assert!(CLEARED.ends_with(')'), "{CLEARED}");
        // Cloudflare leaves `window._cf_chl_opt` set on a page it has cleared (measured on stackoverflow.com and
        // dl.acm.org), so a wait that needs it unset never holds there.
        assert!(!CLEARED.contains("_cf_chl_opt"), "{CLEARED}");
    }

    #[test]
    fn cleared_names_every_title() {
        for named in TITLES {
            assert!(CLEARED.contains(named), "{named}: {CLEARED}");
        }
    }

    #[test]
    fn titles_are_checks() {
        for t in TITLES {
            assert!(is_title(t), "{t}");
            assert!(is_title(&format!("  {t}\n")), "{t}");
        }
        for t in ["Stack Overflow", "Just a moment... with Rust", ""] {
            assert!(!is_title(t), "{t}");
        }
    }

    #[test]
    fn cf_chl_opt_in_a_script_is_a_check() {
        let script =
            "<script>(function(){window._cf_chl_opt={cvId: '3', cType: 'managed'};})();</script>";
        assert!(is_page(&page("Stack Overflow", script)));
        let spaced = "<script>window._cf_chl_opt = {cvId: '3'};</script>";
        assert!(is_page(&page("", &(article(5_000) + spaced))));
        let typed = r#"<script type="text/javascript">var s = "x"; window._cf_chl_opt={cvId: '3'};</script>"#;
        assert!(is_page(&page("", &(article(5_000) + typed))));
    }

    #[test]
    fn quoted_cf_chl_opt_is_not() {
        let quote =
            "<p>Cloudflare's page runs <code>window._cf_chl_opt={cvId: '3'}</code> first.</p>";
        let html = page("How Cloudflare checks", &(article(5_000) + quote));
        assert!(!is_page(&html));
        // A script that only reads it doesn't assign it.
        let reads = "<script>if (window._cf_chl_opt == null) {}</script>";
        assert!(!is_page(&page("Docs", &(article(5_000) + reads))));
        // Data scripts and string literals carry the article's text; they assign nothing.
        for data in [
            r#"<script id="__NEXT_DATA__" type="application/json">{"props":{"body":"window._cf_chl_opt={cvId:'3'}"}}</script>"#,
            r#"<script type="application/ld+json">{"articleBody":"window._cf_chl_opt = {cvId:'3'}"}</script>"#,
            r#"<script>self.__next_f.push([1,"<pre>He said \"hi\"; window._cf_chl_opt={cvId:'3'}</pre>"])</script>"#,
            "<script>const shown = `window._cf_chl_opt={cvId: '3'}`;</script>",
        ] {
            assert!(!is_page(&page("Blog", &(article(6_000) + data))), "{data}");
        }
    }

    #[test]
    fn short_check_title_is_a_check() {
        for t in TITLES {
            let html = page(t, "<p>Enable JavaScript and cookies to continue</p>");
            assert!(is_page(&html), "{t}");
        }
        // A title in the body (the browser's read has no head) counts too.
        assert!(is_page(
            "<html><body><title>Just a moment...</title><p>One moment.</p></body></html>"
        ));
    }

    #[test]
    fn long_page_with_a_check_title_is_not() {
        let html = page("Just a moment...", &article(3_100));
        assert!(!is_short(&html));
        assert!(!is_page(&html));
        assert!(is_short(&page("Just a moment...", &article(1_500))));
    }

    #[test]
    fn verify_you_are_human_only_on_short_pages() {
        let says = "<p>Verify you are human by completing the action below.</p>";
        assert!(is_page(&page("example.com", says)));
        assert!(!is_page(&page("example.com", &(article(3_100) + says))));
    }

    #[test]
    fn widget_scripts_are_not_checks() {
        for script in [
            r#"<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>"#,
            r#"<script src="https://www.google.com/recaptcha/api.js"></script>"#,
            r#"<script src="/cdn-cgi/challenge-platform/scripts/jsd/main.js"></script>"#,
        ] {
            let html = page("Contact us", &format!("<p>Write to us.</p>{script}"));
            assert!(!is_page(&html), "{script}");
        }
    }

    #[test]
    fn cf_mitigated_challenge() {
        let mut h = HeaderMap::new();
        assert!(!is_cf_challenge(&h));
        h.insert("cf-mitigated", "challenge".parse().unwrap());
        assert!(is_cf_challenge(&h));
        h.insert("CF-Mitigated", "Challenge".parse().unwrap());
        assert!(is_cf_challenge(&h));
        h.insert("cf-mitigated", "block".parse().unwrap());
        assert!(!is_cf_challenge(&h));
    }
}
