//! What a bot check looks like to `fetch`.

/// A `wait --fn` expression that is true once the document is parsed and shows no bot check: Cloudflare's
/// `window._cf_chl_opt` is unset and the title is none of the known check titles. It starts `!!(` and doesn't end in
/// `;`: agent-browser never finishes a wait whose expression does.
pub const CLEARED: &str = r#"!!(
  document.readyState !== 'loading' &&
  !window._cf_chl_opt &&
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
        for named in [
            "_cf_chl_opt",
            "Just a moment...",
            "Making sure you're not a bot!",
            "Checking your browser",
            "Verifying your browser",
        ] {
            assert!(CLEARED.contains(named), "{named}: {CLEARED}");
        }
    }
}
