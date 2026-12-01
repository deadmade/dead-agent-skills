use std::env::consts::EXE_SUFFIX;
use std::path::{Path, PathBuf};
use std::time::Duration;

use url::Url;

/// Where the paper APIs live: the real ones unless a test points them at a stub.
pub struct PaperUrls {
    pub arxiv: Url,
    pub openalex: Url,
    pub crossref: Url,
}

/// Where the lookup sources live: the real ones unless a test points them at a stub.
pub struct LookupUrls {
    pub doh: Url,
    /// The directory holding IANA's RDAP bootstrap files.
    pub rdap_bootstrap: Url,
    pub crtsh: Url,
    pub cdx: Url,
    /// The Wayback Machine's root, where `web/<timestamp>id_/<url>` serves a raw capture.
    pub wayback: Url,
    pub internetdb: Url,
    /// OSV's API root, ending in `/`.
    pub osv: Url,
    pub nvd: Url,
    pub epss: Url,
    pub kev: Url,
}

pub struct Config {
    pub papers: PaperUrls,
    pub lookup_urls: LookupUrls,
    /// Replaces every lookup source's own deadline (for tests).
    pub lookup_deadline: Option<Duration>,
    /// How long each paper source may take before a search answers without it.
    pub papers_deadline: Duration,
    pub project: PathBuf,
    pub agent_browser: String,
    /// The search folder (profile slots, the cookie extension, engine rests): per user and machine, not per project.
    /// `None` without a home folder: search then fails, the other tools work.
    pub search_dir: Option<PathBuf>,
}

impl Config {
    /// Reads `WEB_MCP_PROJECT_DIR` (fallback: `CLAUDE_PROJECT_DIR`, then the working directory), `WEB_MCP_AGENT_BROWSER` (unset or empty:
    /// the agent-browser beside this executable, then the one on PATH), `WEB_MCP_SEARCH_DIR` (unset:
    /// `$XDG_DATA_HOME/web-mcp`, `~/.local/share/web-mcp`, or `%LOCALAPPDATA%\web-mcp` on Windows) and
    /// `WEB_MCP_{ARXIV,OPENALEX,CROSSREF,DOH,RDAP,CRTSH,CDX,WAYBACK,INTERNETDB,OSV,NVD,EPSS,KEV}_URL`, each with its default, `WEB_MCP_PAPERS_MS` (8 s; shorter for
    /// tests) and `WEB_MCP_LOOKUP_MS` (unset: each lookup source's own deadline).
    ///
    /// # Errors
    /// When one of the URL variables is not a URL.
    pub fn from_env() -> Result<Self, url::ParseError> {
        let var = |k: &str| std::env::var(k).ok().filter(|v| !v.is_empty());
        let url = |k: &str, default: &str| Url::parse(&var(k).unwrap_or_else(|| default.into()));
        Ok(Self {
            papers: PaperUrls {
                arxiv: url("WEB_MCP_ARXIV_URL", "https://export.arxiv.org/api/query")?,
                openalex: url("WEB_MCP_OPENALEX_URL", "https://api.openalex.org/works")?,
                crossref: url("WEB_MCP_CROSSREF_URL", "https://api.crossref.org/works")?,
            },
            lookup_urls: LookupUrls {
                doh: url("WEB_MCP_DOH_URL", "https://cloudflare-dns.com/dns-query")?,
                rdap_bootstrap: url("WEB_MCP_RDAP_URL", "https://data.iana.org/rdap/")?,
                crtsh: url("WEB_MCP_CRTSH_URL", "https://crt.sh/")?,
                cdx: url("WEB_MCP_CDX_URL", "https://web.archive.org/cdx/search/cdx")?,
                wayback: url("WEB_MCP_WAYBACK_URL", "https://web.archive.org/")?,
                internetdb: url("WEB_MCP_INTERNETDB_URL", "https://internetdb.shodan.io/")?,
                osv: url("WEB_MCP_OSV_URL", "https://api.osv.dev/v1/")?,
                nvd: url(
                    "WEB_MCP_NVD_URL",
                    "https://services.nvd.nist.gov/rest/json/cves/2.0",
                )?,
                epss: url("WEB_MCP_EPSS_URL", "https://api.first.org/data/v1/epss")?,
                kev: url(
                    "WEB_MCP_KEV_URL",
                    "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
                )?,
            },
            lookup_deadline: var("WEB_MCP_LOOKUP_MS")
                .and_then(|v| v.parse().ok())
                .map(Duration::from_millis),
            papers_deadline: var("WEB_MCP_PAPERS_MS")
                .and_then(|v| v.parse().ok())
                .map_or(Duration::from_secs(8), Duration::from_millis),
            project: project_dir(var("WEB_MCP_PROJECT_DIR"), var("CLAUDE_PROJECT_DIR")),
            agent_browser: agent_browser(
                var("WEB_MCP_AGENT_BROWSER"),
                std::env::current_exe().ok(),
                Path::is_file,
            ),
            search_dir: search_dir(|k| {
                std::env::var_os(k)
                    .filter(|v| !v.is_empty())
                    .map(PathBuf::from)
            }),
        })
    }
}

fn project_dir(portable: Option<String>, claude: Option<String>) -> PathBuf {
    portable
        .or(claude)
        .map_or_else(|| PathBuf::from("."), PathBuf::from)
}

/// The agent-browser to run: `explicit` (empty counts as unset), else the one beside `exe` (a plugin's `libexec/`
/// holds both binaries), else the one on PATH.
fn agent_browser(
    explicit: Option<String>,
    exe: Option<PathBuf>,
    is_file: impl Fn(&Path) -> bool,
) -> String {
    explicit
        .filter(|e| !e.is_empty())
        .or_else(|| {
            let sibling = exe?.with_file_name(format!("agent-browser{EXE_SUFFIX}"));
            // A path that isn't UTF-8 can't be a `String` unchanged: PATH's copy is the better guess.
            let path = sibling.to_str()?;
            is_file(&sibling).then(|| path.to_owned())
        })
        .unwrap_or_else(|| "agent-browser".into())
}

/// Never a shared folder such as the temp dir: another user could plant the wrapper web-mcp runs there.
fn search_dir(var: impl Fn(&str) -> Option<PathBuf>) -> Option<PathBuf> {
    if let Some(d) = var("WEB_MCP_SEARCH_DIR") {
        return Some(d);
    }
    let data = if cfg!(windows) {
        var("LOCALAPPDATA")
    } else {
        var("XDG_DATA_HOME").or_else(|| var("HOME").map(|h| h.join(".local/share")))
    };
    data.map(|d| d.join("web-mcp"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn project_directory_is_portable_and_backwards_compatible() {
        assert_eq!(project_dir(None, None), PathBuf::from("."));
        assert_eq!(
            project_dir(None, Some("legacy".into())),
            PathBuf::from("legacy")
        );
        assert_eq!(
            project_dir(Some("portable".into()), Some("legacy".into())),
            PathBuf::from("portable")
        );
    }

    fn sibling() -> PathBuf {
        PathBuf::from(format!("/p/libexec/agent-browser{EXE_SUFFIX}"))
    }

    #[test]
    fn agent_browser_prefers_the_override() {
        let found = agent_browser(
            Some("/x/ab".into()),
            Some("/p/libexec/web-mcp".into()),
            |_| true,
        );
        assert_eq!(found, "/x/ab");
    }

    #[test]
    fn agent_browser_ignores_an_empty_override() {
        let found = agent_browser(
            Some(String::new()),
            Some("/p/libexec/web-mcp".into()),
            |p| p == sibling(),
        );
        // As paths: on Windows `with_file_name` joins with `\`, so the strings differ.
        assert_eq!(Path::new(&found), sibling());
    }

    #[test]
    fn agent_browser_uses_the_sibling() {
        let found = agent_browser(None, Some("/p/libexec/web-mcp".into()), |p| p == sibling());
        assert_eq!(Path::new(&found), sibling());
    }

    #[test]
    fn agent_browser_falls_back_to_path() {
        let found = agent_browser(None, Some("/p/libexec/web-mcp".into()), |_| false);
        assert_eq!(found, "agent-browser");
    }

    #[test]
    fn search_dir_needs_a_home() {
        fn env<'a>(pairs: &'a [(&'a str, &'a str)]) -> impl Fn(&str) -> Option<PathBuf> + 'a {
            move |k| {
                pairs
                    .iter()
                    .find(|(n, _)| *n == k)
                    .map(|(_, v)| PathBuf::from(v))
            }
        }
        assert_eq!(search_dir(env(&[])), None);
        assert_eq!(
            search_dir(env(&[("WEB_MCP_SEARCH_DIR", "/s"), ("HOME", "/h")])),
            Some(PathBuf::from("/s"))
        );
        let home = if cfg!(windows) {
            "LOCALAPPDATA"
        } else {
            "XDG_DATA_HOME"
        };
        assert_eq!(
            search_dir(env(&[(home, "/d")])),
            Some(PathBuf::from("/d/web-mcp"))
        );
    }
}
