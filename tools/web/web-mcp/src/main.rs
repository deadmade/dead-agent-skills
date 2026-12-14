mod api;
mod archive;
mod bot_check;
mod config;
mod engines;
mod extract;
mod fetch;
mod fuse;
mod guard;
mod images;
mod limits;
mod lookup;
mod pace;
mod papers;
mod passages;
mod rank;
mod rows;
mod search;
mod tools;

use std::sync::Arc;

use browser_core::browser::Browser;
use browser_core::profile::Profiles;
use browser_core::window::{Window, tie_to_process};
use rmcp::{ServiceExt, transport::stdio};

/// State shared by every tool call.
pub struct Ctx {
    pub cfg: config::Config,
    pub http: reqwest::Client,
    /// Same, but its resolver never hands out private addresses: for fetches that may not reach them.
    pub http_public: reqwest::Client,
    pub limits: limits::HostLimits,
    pub archive: archive::Archive,
    pub inflight: fetch::Inflight,
    pub lookup: lookup::Cache,
    /// `Err` without a search folder: then `search`, `browser`, `rows` and the fetch fallback fail.
    pub profiles: Result<Arc<Profiles>, String>,
    pub browser: Browser,
    /// Each engine's turn: its tab serves one search at a time.
    pub turns: engines::Turns,
}

impl Ctx {
    /// Appends `line` to `blocks.jsonl` in the search folder, shared by every web-mcp on the machine. Nothing is
    /// written without a search folder, and a failed write is ignored.
    pub async fn append_block_log(&self, line: serde_json::Value) {
        let Some(dir) = &self.cfg.search_dir else {
            return;
        };
        let mut line = line.to_string();
        line.push('\n');
        let path = dir.join("blocks.jsonl");
        // One `write_all` on an append-mode file: concurrent engines and processes never interleave inside a line.
        let _ = tokio::task::spawn_blocking(move || {
            use std::io::Write as _;
            std::fs::OpenOptions::new()
                .append(true)
                .create(true)
                .open(path)?
                .write_all(line.as_bytes())
        })
        .await;
    }
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tie_to_process();
    if std::env::args().nth(1).is_some_and(|a| a == "--version") {
        println!("web-mcp {}", env!("CARGO_PKG_VERSION"));
        return Ok(());
    }
    let cfg = config::Config::from_env()?;
    let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
    let archive = archive::Archive::open(&cfg.project, &jiff::ZonedDateTime::now())?;
    let http = fetch::client(false)?;
    let profiles = Profiles::new(cfg.search_dir.clone()).map(Arc::new);
    let ctx = Ctx {
        browser: browser_from(&cfg, profiles.clone()),
        profiles,
        archive,
        http,
        http_public: fetch::client(true)?,
        limits: limits::HostLimits::default(),
        inflight: fetch::Inflight::default(),
        lookup: lookup::Cache::default(),
        turns: engines::Turns::new(),
        cfg,
    };
    let ctx = Arc::new(ctx);
    let served = tools::Server::new(Arc::clone(&ctx))
        .serve(stdio())
        .await?
        .waiting()
        .await;
    // stdin closed: don't leave the sessions' daemons and browsers behind.
    ctx.browser.close_all().await;
    served?;
    Ok(())
}

/// The browser over the window of `profiles`. `WEB_MCP_FALLBACK_MS` shortens the fetch fallback's deadline (for
/// tests).
fn browser_from(cfg: &config::Config, profiles: Result<Arc<Profiles>, String>) -> Browser {
    let mut b = Browser::new(&cfg.agent_browser, Window::new(profiles));
    if let Some(ms) = std::env::var("WEB_MCP_FALLBACK_MS")
        .ok()
        .and_then(|v| v.parse().ok())
    {
        b.fallback_deadline = std::time::Duration::from_millis(ms);
    }
    b
}
