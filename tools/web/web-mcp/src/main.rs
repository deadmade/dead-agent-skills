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
mod pace;
mod papers;
mod passages;
mod rank;
mod rows;
mod search;
mod tools;

use std::collections::{HashMap, HashSet};
use std::sync::{Arc, Mutex};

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
    pub archives: archive::Archives,
    pub inflight: fetch::Inflight,
    /// `Err` without a search folder: then `search`, `browser`, `rows` and the fetch fallback fail.
    pub profiles: Result<Arc<Profiles>, String>,
    pub browser: Browser,
    /// Each engine's turn: its tab serves one search at a time.
    pub turns: engines::Turns,
    /// Hosts whose recognised bot check cleared in the browser, for the life of the process: `fetch` loads their HTML
    /// pages in the browser first.
    pub passed_hosts: Mutex<HashSet<String>>,
    /// One lock per host, held through a check's browser wait, so one tab waits on a host's check at a time.
    pub check_locks: Mutex<HashMap<String, Arc<tokio::sync::Mutex<()>>>>,
}

impl Ctx {
    /// Appends a bot check that `fetch` or a search's page fetch met on `host` to the block log: whether it cleared and
    /// how long it took. The line names the host only, never a path, query or URL.
    pub async fn log_check(&self, host: &str, cleared: bool, ms: u64) {
        self.append_block_log(serde_json::json!({
            "at": jiff::Timestamp::now().to_string(),
            "outcome": "check",
            "host": host,
            "cleared": cleared,
            "ms": ms,
            "pid": std::process::id(),
        }))
        .await;
    }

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

// The Linux release is a static musl binary, whose allocator stalls parallel parsing (Cargo.toml).
#[cfg(target_env = "musl")]
#[global_allocator]
static GLOBAL: mimalloc::MiMalloc = mimalloc::MiMalloc;

// Parsing and extraction run on the blocking pool, so the async workers mostly wait: two are enough.
#[tokio::main(worker_threads = 2)]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tie_to_process();
    if std::env::args().nth(1).is_some_and(|a| a == "--version") {
        #[expect(
            clippy::print_stdout,
            reason = "--version answers before stdout becomes the MCP channel"
        )]
        {
            println!("web-mcp {}", env!("CARGO_PKG_VERSION"));
        }
        return Ok(());
    }
    let cfg = config::Config::from_env()?;
    let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
    let archives = archive::Archives::new(config::default_folder(
        cfg.project.clone(),
        // Unreadable counts as no project, like a filesystem root.
        std::env::current_dir().unwrap_or_default(),
        std::env::current_exe().ok().as_deref(),
        cfg.search_dir.as_deref(),
    ));
    let http = fetch::client(false)?;
    let profiles = Profiles::new(cfg.search_dir.clone()).map(Arc::new);
    let ctx = Ctx {
        browser: browser_from(&cfg, profiles.clone()),
        profiles,
        archives,
        http,
        http_public: fetch::client(true)?,
        limits: limits::HostLimits::default(),
        inflight: fetch::Inflight::default(),
        turns: engines::Turns::new(),
        passed_hosts: Mutex::default(),
        check_locks: Mutex::default(),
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
