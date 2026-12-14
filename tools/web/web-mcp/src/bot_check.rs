//! What a bot check looks like to `fetch`.

/// A `wait --fn` expression that is true once the document is parsed and its title is none of the known check titles.
/// It leaves out Cloudflare's `window._cf_chl_opt`: a page Cloudflare has cleared keeps it set. It starts `!!(` and
/// doesn't end in `;`: agent-browser never finishes a wait whose expression does.
pub const CLEARED: &str = r#"!!(
  document.readyState !== 'loading' &&
  !["Just a moment...", "Making sure you're not a bot!", "Checking your browser", "Verifying your browser"]
    .includes(document.title.trim())
)"#;

#[cfg(test)]
mod tests {
    use super::CLEARED;

    #[test]
    fn cleared_is_a_wait_expression() {
        let start = "!!(\n  document.readyState !== 'loading' &&";
        assert!(CLEARED.starts_with(start), "{CLEARED}");
        // agent-browser never finishes a `wait --fn` whose expression ends in `;`.
        assert!(CLEARED.ends_with(')'), "{CLEARED}");
        // Cloudflare leaves `window._cf_chl_opt` set on a page it has cleared (measured on stackoverflow.com and
        // dl.acm.org), so a wait that needs it unset never holds there.
        assert!(!CLEARED.contains("_cf_chl_opt"), "{CLEARED}");
        for named in [
            "Just a moment...",
            "Making sure you're not a bot!",
            "Checking your browser",
            "Verifying your browser",
        ] {
            assert!(CLEARED.contains(named), "{named}: {CLEARED}");
        }
    }
}
