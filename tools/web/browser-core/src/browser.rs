//! agent-browser, driven as a child process: one `--json` call per action. Every session but the window's owner is
//! a tab of web-mcp's one browser window (`window.rs`), attached with `--cdp <url> --pin-tab`. Before a `click` or
//! `press` the tab is raised: `tab list` names it and one HTTP GET to the window's debug port activates it (`raise`).

use std::collections::BTreeMap;
use std::ffi::{OsStr, OsString};
use std::fmt;
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::Mutex;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;

use serde_json::{Value, json};
use tokio::io::AsyncWriteExt as _;
use tokio::process::Command;
use url::Url;

use crate::window::{Live, Window};

/// Sessions the fetch fallback names for itself; the `browser` tool may not use them.
const FETCH_PREFIX: &str = "web-mcp-fetch-";
/// The HTTP status of the tab's own navigation: a number on a loaded page (agent-browser 0.43.0 answered 403 for a
/// 403 page and 200 for a 200 and a `data:` page), `undefined` or 0 where the browser doesn't know it.
const STATUS_JS: &str = "performance.getEntriesByType('navigation')[0]?.responseStatus";

/// A session name for the `browser` tool: short (agent-browser's socket path is length-limited),
/// plain, not flag-like and not one of web-mcp's own.
///
/// # Errors
/// What is wrong with the name.
pub fn check_session(s: &str) -> Result<(), String> {
    let plain = (1..=32).contains(&s.len())
        && s.chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
        && !s.starts_with('-');
    if !plain {
        return Err("session must be 1-32 characters of letters, digits, `_` and `-`, not starting with `-`".into());
    }
    if let Some(p) = [FETCH_PREFIX, "search-", "web-mcp-search-"]
        .into_iter()
        .find(|p| s.starts_with(p))
    {
        return Err(format!("session names starting with `{p}` are reserved"));
    }
    if s == "window" {
        return Err("the session name `window` is reserved".into());
    }
    Ok(())
}

/// Per call; a browser that hangs is killed.
const CALL_TIMEOUT: Duration = Duration::from_secs(60);
/// Characters of page output per call: under Claude Code's 25,000-token cap on MCP results.
const MAX_OUTPUT: &str = "40000";

#[derive(Debug)]
pub enum BrowserError {
    Missing,
    Failed(String),
    /// `render`'s deadline passed.
    Timeout(Duration),
    /// The session's tab is gone (closed by hand, or with its window): `tab new` binds a new one.
    TabGone(String),
}

impl fmt::Display for BrowserError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Missing => f.write_str(
                "agent-browser was not found. Set WEB_MCP_AGENT_BROWSER to your own copy (https://github.com/vercel-labs/agent-browser/releases), or reinstall the web-mcp plugin, which brings one.",
            ),
            Self::Failed(m) | Self::TabGone(m) => f.write_str(m),
            Self::Timeout(d) => write!(f, "the page did not finish within {} s", d.as_secs_f32()),
        }
    }
}

/// What a call in a session's tab answered.
pub struct SessionAnswer<T> {
    pub result: Result<T, BrowserError>,
    /// The session had opened a page and it is gone (its tab was closed, or Chrome came back): this call ran in
    /// a new tab. Set whether the call succeeded or not, once per loss, and never for an `open`.
    pub page_gone: bool,
}

pub struct Browser {
    bin: PathBuf,
    /// How long the fetch fallback's batch may take.
    pub fallback_deadline: Duration,
    window: Window,
    /// The window as last seen; `None` until a call needed it.
    live: Mutex<Option<Live>>,
    /// The attached sessions this process has run and not closed, with their generation. Only these are ever
    /// closed: a `close` on a session without a daemon starts one and leaks a tab (web-mcp-one-window/findings.md).
    ran: Mutex<BTreeMap<String, u32>>,
    /// The generation each session key's page was opened in; `None`: that page is gone and no answer has said so yet.
    /// A key without an entry never opened a page.
    page_generation: Mutex<BTreeMap<String, Option<u32>>>,
    /// The owner's config, from its first call; shutdown closes the owner under it.
    owner_config: Mutex<Option<PathBuf>>,
    /// Held from raising a tab until its input is sent: only the front tab takes input, so another session raising
    /// its own tab in between would hide this one again. It orders web-mcp's own raises against each other and nothing
    /// else: web-mcp's `tab new` (a rebind after `tab_gone`), a fresh session's first tab (agent-browser's own) and a
    /// person bringing another tab forward all run outside it, and may take the front from a session that is typing
    /// (unmeasured).
    front: tokio::sync::Mutex<()>,
    /// The client that activates a tab through Chrome's debug port, built on the first raise.
    http: std::sync::OnceLock<Option<reqwest::Client>>,
    /// Where agent-browser keeps its sessions' `.pid` and `.sock` files; `None` where that isn't known.
    socket_dir: Option<PathBuf>,
}

/// A search's page load, in an engine's tab.
pub struct SearchRun<'a> {
    /// The `wait --fn` expression that is true once the page shows results, no results or a block.
    /// It must not end in `;`: agent-browser 0.43.0 never finishes such a wait, so it would run out its whole timeout.
    pub ready_js: &'a str,
}

/// A wait that `rendered_page` puts after its `open`.
#[derive(Clone, Copy, Debug)]
pub struct Wait<'a> {
    /// The `wait --fn` expression that is true once the page is as the caller wants it. It must not end in `;`
    /// (see `SearchRun::ready_js`).
    pub js: &'a str,
    /// How long the whole wait may take, within the deadline less `READ_MARGIN`. It runs as two waits of half each:
    /// agent-browser's `wait --fn` stops at its first failed evaluation (read in its source, v0.43.0 and v0.45.0), as a
    /// reload of the page makes, so the second wait carries on in the document the reload brought.
    pub timeout: Duration,
}

/// What `rendered_page` read.
#[derive(Debug)]
pub struct Rendered {
    /// The rendered `<body>`.
    pub html: String,
    /// The URL the browser ended on, redirects included.
    pub landed: Url,
    /// The HTTP status of the tab's own navigation: `None` where the browser doesn't know it, or the read failed.
    pub status: Option<u16>,
    /// The page's `<title>`, which the `<body>` read doesn't have.
    pub title: String,
    /// Whether the last of the two waits succeeded, that is, did not time out, and did not answer `"result": false`:
    /// agent-browser 0.45.0 answered a wait with success and `"result": false` (a Cloudflare page, cause unknown). The
    /// page is read either way.
    pub wait_held: bool,
}

/// How a call reaches the browser. Every call passes `--config`, drops the user's `AGENT_BROWSER_*` variables and
/// runs in the search dir.
#[derive(Clone, Copy)]
enum Via<'a> {
    /// The window's owner, under its slot's `profiles/<n>/agent-browser.json`.
    Owner(&'a Path),
    /// A tab of the window at `cdp`, under the attach config.
    Tab { config: &'a Path, cdp: &'a str },
    /// The attach config without `--cdp`: an attached session's `close`, which works after its Chrome died.
    Detached(&'a Path),
}

/// Attached calls' `AGENT_BROWSER_DEFAULT_TIMEOUT`: a constant, because it is part of agent-browser's daemon
/// fingerprint. A search's `wait` carries its own `--timeout`.
pub const ATTACHED_TIMEOUT: Duration = Duration::from_secs(8);

/// Points `cmd` at the config with `--config` (and, for a tab, the window), runs it in the search dir and drops every
/// `AGENT_BROWSER_*` variable of `env` (web-mcp's), so nothing of the user's agent-browser setup applies.
fn isolate(cmd: &mut Command, via: Via<'_>, env: impl IntoIterator<Item = (OsString, OsString)>) {
    let (config, dir) = match via {
        // `<search dir>/profiles/<n>/agent-browser.json`
        Via::Owner(c) => (c, c.ancestors().nth(3)),
        Via::Tab { config, cdp } => {
            cmd.args(["--cdp", cdp, "--pin-tab"]);
            (config, config.parent())
        }
        Via::Detached(c) => (c, c.parent()),
    };
    cmd.arg("--config").arg(config);
    for (k, _) in env {
        // Windows names are case-insensitive.
        if k.to_string_lossy()
            .to_ascii_uppercase()
            .starts_with("AGENT_BROWSER_")
        {
            cmd.env_remove(k);
        }
    }
    if !matches!(via, Via::Owner(_)) {
        cmd.env(
            "AGENT_BROWSER_DEFAULT_TIMEOUT",
            ATTACHED_TIMEOUT.as_millis().to_string(),
        );
    }
    if let Some(dir) = dir {
        cmd.current_dir(dir);
    }
}

/// Whether `command` is input, which agent-browser reports as done while delivering nothing to a hidden tab
/// (agent-browser#2146). Measured 2026-11-06, in a hidden tab: in the replay that found it, `click` and `press`
/// delivered 0 of 3 each, while `fill`, `type` and `scroll` did their work there. The reads and `eval` were not
/// measured in a hidden tab. One machine, one browser.
fn is_input(command: &str) -> bool {
    matches!(command, "click" | "press")
}

/// How long input waits for the front tab before it goes on without the lock. A step holds it for a `tab list`, one
/// request to Chrome (at most `RAISE_TIMEOUT`) and the input batch, and only one tab can be in front, so engines type
/// one at a time while the waits last: a typed follow-up search takes about the sum of its engines' typing, not the
/// longest. A waiter that has waited `FRONT_WAIT` raises its own tab and types anyway, which takes the front from the
/// session typing then, so either may lose its keys (the search falls back to loading the URL, or the engine times
/// out); with the three default engines that starts at about 2.5 s a batch, because the third waits through two (the
/// fake showed two batches overlapping at 2 s a batch). How long one step takes was not measured: the follow-ups of one
/// live run, when four engines ran by default, finished in 6.1 to 8.3 s in all, which says nothing of the longest
/// batch.
/// In the test fake, engines timed out at 3 s a step. The 5 s is a guess: it lets a step finish, and a hung holder
/// costs each waiter up to 5 s of the 8 s the engines have for typing (`slow_typing_times_out_without_a_second_load`).
const FRONT_WAIT: Duration = Duration::from_secs(5);
/// How long Chrome's activate request may take. The 2 s is a guess, not a measured latency: the request goes to the
/// browser process on this machine, and a hung one costs each input this much before it goes on.
const RAISE_TIMEOUT: Duration = Duration::from_secs(2);

/// The client for Chrome's debug port: no redirects, and no proxy from the environment, because the port is on this
/// machine and a proxy would take the request to its own loopback (a refused activation, the click lost as before).
/// `None` when reqwest can't build a client (no TLS provider); the raise is then skipped.
fn loopback_client() -> Option<reqwest::Client> {
    reqwest::Client::builder()
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .ok()
}
/// How long a `close` may take.
const CLOSE_TIMEOUT: Duration = Duration::from_secs(5);
/// What a search batch keeps back from the daemon's wait for everything else: web-mcp-search/findings.md measured ~1 s
/// of process start, `open` and reads beyond the wait (3000/8000 ms waits: 4.0/8.9 s calls) and up to 2 s for a whole
/// warm batch, so 2 s lets a page that never gets ready still be read inside the deadline.
pub const READ_MARGIN: Duration = Duration::from_secs(2);

/// The agent-browser session of `key` in generation `g`.
fn name(key: &str, g: u32) -> String {
    let pid = std::process::id(); // sessions are global per user: another web-mcp may be running
    match key.strip_prefix(FETCH_PREFIX) {
        Some(k) => format!("{FETCH_PREFIX}{pid}-g{g}-{k}"),
        None => format!("web-mcp-{pid}-g{g}-{key}"),
    }
}

/// Runs `bin --session <session> --json <via's flags> … <args>` and returns its `data`.
async fn call(
    bin: &Path,
    session: &str,
    args: &[String],
    stdin: Option<&str>,
    limits: bool,
    via: Via<'_>,
) -> Result<Value, BrowserError> {
    let mut cmd = Command::new(bin);
    cmd.args(["--session", session, "--json"]);
    isolate(&mut cmd, via, std::env::vars_os());
    if limits {
        cmd.args(["--max-output", MAX_OUTPUT, "--content-boundaries"]);
    }
    let mut child = cmd
        .args(args)
        .stdin(if stdin.is_some() {
            Stdio::piped()
        } else {
            Stdio::null()
        })
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true)
        .spawn()
        .map_err(|e| match e.kind() {
            std::io::ErrorKind::NotFound => BrowserError::Missing,
            _ => BrowserError::Failed(format!("could not start agent-browser: {e}")),
        })?;
    let mut pipe = child.stdin.take();
    let write = async move {
        if let (Some(input), Some(pipe)) = (stdin, pipe.as_mut()) {
            let _ = pipe.write_all(input.as_bytes()).await; // a dead child shows in its output
        }
        drop(pipe); // EOF
    };
    // The write runs beside the reads, so a big input can't deadlock on a full pipe, and both
    // sit under the timeout; dropping the future on timeout kills the child (kill_on_drop).
    let (out, ()) = tokio::time::timeout(CALL_TIMEOUT, async {
        let (out, ()) = tokio::join!(child.wait_with_output(), write);
        (out, ())
    })
    .await
    .map_err(|_| BrowserError::Failed("agent-browser did not answer within 60 s".into()))?;
    let out = out.map_err(|e| BrowserError::Failed(e.to_string()))?;
    let stdout = String::from_utf8_lossy(&out.stdout);
    let Ok(v) = serde_json::from_str::<Value>(stdout.trim()) else {
        let err = String::from_utf8_lossy(&out.stderr);
        let msg = format!("{}{}", stdout.trim(), err.trim());
        return Err(BrowserError::Failed(if msg.is_empty() {
            format!("agent-browser exited with {} and no output", out.status)
        } else {
            msg
        }));
    };
    if v["success"] == false {
        return Err(if v["code"] == "tab_gone" {
            BrowserError::TabGone(failure(&v))
        } else {
            BrowserError::Failed(failure(&v))
        });
    }
    Ok(v.get("data").cloned().unwrap_or(v))
}

impl Browser {
    /// `name` as configured: found on PATH, or kept as given so that running it reports `Missing`.
    #[must_use]
    pub fn new(name: &str, window: Window) -> Self {
        Self {
            // Absolute: calls run in the search dir.
            bin: Self::resolve(name)
                .map_or_else(|| name.into(), |p| std::path::absolute(&p).unwrap_or(p)),
            fallback_deadline: Duration::from_secs(30),
            window,
            live: Mutex::default(),
            ran: Mutex::default(),
            page_generation: Mutex::default(),
            owner_config: Mutex::default(),
            front: tokio::sync::Mutex::default(),
            http: std::sync::OnceLock::new(),
            // The default dir: every call drops `AGENT_BROWSER_SOCKET_DIR` with the rest of `AGENT_BROWSER_*`.
            socket_dir: std::env::var_os("XDG_RUNTIME_DIR")
                .filter(|d| !cfg!(windows) && !d.is_empty())
                .map(|d| PathBuf::from(d).join("agent-browser")),
        }
    }

    /// The key of the user's session `name`. Run, batch and close map it to the current generation's agent-browser
    /// session, `web-mcp-<pid>-g<n>-<name>`: the pid keeps two servers off the same tab. At most `web-mcp-` + 10 pid
    /// digits + `-g99-` (longer after 99 browser restarts) + 32 name characters = 55 bytes, which leaves room in
    /// agent-browser's ~103-byte socket path.
    #[must_use]
    pub fn session(&self, name: &str) -> String {
        name.to_owned()
    }

    /// Starts the window, or asks its owner whether Chrome came back on a new url: before any deadline starts.
    ///
    /// # Errors
    /// When there is no search folder, browser or extension, or the owner fails.
    pub async fn warm(&self) -> Result<(), BrowserError> {
        self.live(true).await.map(drop)
    }

    /// The window: the one last seen unless `fresh` (or none was), else the owner's answer now. A newer generation
    /// closes the old one's sessions in the background.
    async fn live(&self, fresh: bool) -> Result<Live, BrowserError> {
        let cached = self.live.lock().expect("window").clone();
        if !fresh && let Some(l) = cached {
            return Ok(l);
        }
        let now = self.window.live(self).await.map_err(BrowserError::Failed)?;
        let renewed = {
            let mut cur = self.live.lock().expect("window");
            // A racing call already saw this generation or a later one.
            if let Some(c) = cur.as_ref().filter(|c| c.r#gen >= now.r#gen) {
                return Ok(c.clone());
            }
            cur.replace(now.clone()).is_some()
        };
        if renewed {
            self.retire(now.r#gen);
        }
        Ok(now)
    }

    /// Closes, in the background and without `--cdp`, the sessions of generations before `current`: their Chrome is
    /// gone.
    fn retire(&self, current: u32) {
        let old: BTreeMap<String, u32> = {
            let mut ran = self.ran.lock().expect("sessions");
            let (old, keep) = std::mem::take(&mut *ran)
                .into_iter()
                .partition(|(_, g)| *g < current);
            *ran = keep;
            old
        };
        if old.is_empty() {
            return;
        }
        let Ok(config) = self.window.attach_config() else {
            return;
        };
        let bin = self.bin.clone();
        tokio::spawn(async move {
            let close = ["close".to_owned()];
            futures::future::join_all(old.keys().map(|s| {
                let close = call(&bin, s, &close, None, false, Via::Detached(&config));
                tokio::time::timeout(CLOSE_TIMEOUT, close)
            }))
            .await;
        });
    }

    /// Notes `key`'s session in generation `g` as run, and returns it.
    fn track(&self, key: &str, g: u32) -> String {
        let s = name(key, g);
        self.ran.lock().expect("sessions").insert(s.clone(), g);
        s
    }

    /// Runs `op` in `key`'s tab of the window. A `click` or `press` first raises the tab (`with_front`: `tab list` and
    /// one request to Chrome's debug port). A gone tab gets one `tab new` and one retry; any other failure asks the
    /// owner again, and a new generation (Chrome came back) gets one retry under its new name. Says when the page the
    /// session had opened is gone.
    async fn attached(&self, key: &str, op: Op<'_>) -> SessionAnswer<Value> {
        let window = self.live(false).await.and_then(|live| {
            let config = self.window.attach_config().map_err(BrowserError::Failed)?;
            Ok((live, config))
        });
        let (mut live, config) = match window {
            Ok(w) => w,
            Err(e) => {
                return SessionAnswer {
                    result: Err(e),
                    page_gone: false,
                };
            }
        };
        let (mut rebound, mut renewed) = (false, false);
        let result = loop {
            let session = self.track(key, live.r#gen);
            let via = Via::Tab {
                config: &config,
                cdp: &live.url,
            };
            let answer = match op {
                Op::Run(args) if args.first().is_some_and(|c| is_input(c)) => {
                    let input = self.run_with(&session, args, None, true, via);
                    self.with_front(&session, via, input).await
                }
                Op::Run(args) => self.run_with(&session, args, None, true, via).await,
                Op::Batch(cmds, limits, may_fail) => self
                    .batch_with(&session, cmds, limits, via, may_fail, false)
                    .await
                    .map(Value::Array),
            };
            match answer {
                Err(BrowserError::TabGone(_)) if !rebound => {
                    rebound = true;
                    let new = ["tab".to_owned(), "new".to_owned()];
                    if let Err(e) = self.run_with(&session, &new, None, false, via).await {
                        break Err(e);
                    }
                }
                Err(BrowserError::Failed(e)) if !renewed => {
                    renewed = true;
                    match self.live(true).await {
                        Ok(now) if now.r#gen != live.r#gen => live = now,
                        _ => break Err(BrowserError::Failed(e)),
                    }
                }
                answer => break answer,
            }
        };
        let mut pages = self.page_generation.lock().expect("pages");
        // Another call may have noticed the restart: this one then ran in the new generation from the start.
        let gone = pages
            .get(key)
            .is_some_and(|page| rebound || *page != Some(live.r#gen));
        let opens = matches!(op, Op::Run(args) if args.first().is_some_and(|c| c == "open"));
        if opens {
            // A failed `open` may have loaded its page, but it doesn't bring back one that is gone.
            let page = (result.is_ok() || !gone).then_some(live.r#gen);
            pages.insert(key.to_owned(), page);
        } else if gone {
            pages.remove(key); // said now, and the new tab holds no page
        }
        SessionAnswer {
            result,
            page_gone: gone && !opens,
        }
    }

    /// Whether this process has `key`'s tab (a key from `session`) open in the window as last seen.
    ///
    /// # Panics
    /// When another thread panicked holding the window or session lock.
    #[must_use]
    pub fn has_tab(&self, key: &str) -> bool {
        let live = self.live.lock().expect("window").clone();
        live.is_some_and(|l| {
            self.ran
                .lock()
                .expect("sessions")
                .contains_key(&name(key, l.r#gen))
        })
    }

    /// Closes `key`'s tab (a key from `session`) and forgets it; a session this process never ran is left alone.
    ///
    /// # Errors
    /// As `run`; never retried.
    ///
    /// # Panics
    /// When another thread panicked holding the window, session or page lock.
    pub async fn close(&self, key: &str) -> Result<Value, BrowserError> {
        self.page_generation.lock().expect("pages").remove(key);
        let live = self.live.lock().expect("window").clone();
        let Some(live) = live else {
            return Ok(json!({"closed": false}));
        };
        let session = name(key, live.r#gen);
        if self
            .ran
            .lock()
            .expect("sessions")
            .remove(&session)
            .is_none()
        {
            return Ok(json!({"closed": false}));
        }
        let config = self.window.attach_config().map_err(BrowserError::Failed)?;
        self.end(&session, &config, Some(&live.url)).await
    }

    /// `tab close` while `session`'s generation is current (`cdp`), then `close` without `--cdp`, which also works
    /// after its Chrome died. A tab already gone counts as closed.
    async fn end(
        &self,
        session: &str,
        config: &Path,
        cdp: Option<&str>,
    ) -> Result<Value, BrowserError> {
        let tab = match cdp {
            Some(cdp) => {
                let tab_close = ["tab".to_owned(), "close".to_owned()];
                let via = Via::Tab { config, cdp };
                self.run_with(session, &tab_close, None, false, via).await
            }
            None => Ok(Value::Null),
        };
        let tab = match tab {
            Err(BrowserError::TabGone(_)) => Ok(Value::Null),
            // shortcut: this text is assumed, not seen; the owner's blank tabs keep it from happening.
            Err(BrowserError::Failed(m)) if m.contains("Cannot close the last tab") => {
                Ok(Value::Null)
            }
            t => t,
        };
        let close = ["close".to_owned()];
        let closed = self
            .run_with(session, &close, None, false, Via::Detached(config))
            .await;
        tab.and(closed)
    }

    /// Closes every session still open, in parallel, best effort, each within 5 s; then the owner, which closes
    /// Chrome.
    ///
    /// # Panics
    /// When another thread panicked holding the window, session or owner lock.
    pub async fn close_all(&self) {
        let ran = std::mem::take(&mut *self.ran.lock().expect("sessions"));
        let live = self.live.lock().expect("window").clone();
        if let (Some(live), Ok(config)) = (&live, self.window.attach_config()) {
            futures::future::join_all(ran.iter().map(|(s, g)| {
                let cdp = (*g == live.r#gen).then_some(live.url.as_str());
                tokio::time::timeout(CLOSE_TIMEOUT, self.end(s, &config, cdp))
            }))
            .await;
        }
        let owner = self.owner_config.lock().expect("owner").clone();
        if let Some(config) = owner {
            let (owner, close) = (self.window.owner(), ["close".to_owned()]);
            let close = self.run_owner(&owner, &config, &close);
            let _ = tokio::time::timeout(CLOSE_TIMEOUT, close).await;
        }
    }

    /// A path to an existing file, or `name` found on PATH. On Windows each `PATHEXT` extension is
    /// tried too, so npm's `agent-browser.cmd` resolves (Rust runs `.cmd` files through cmd.exe itself).
    #[must_use]
    fn resolve(name: &str) -> Option<PathBuf> {
        Self::resolve_on(name, &std::env::var_os("PATH").unwrap_or_default())
    }

    /// `resolve` with `path` in place of PATH.
    #[must_use]
    pub(crate) fn resolve_on(name: &str, path: &OsStr) -> Option<PathBuf> {
        let exts = std::env::var("PATHEXT").unwrap_or_else(|_| ".COM;.EXE;.BAT;.CMD".into());
        resolve_in(name, path, cfg!(windows).then_some(exts.as_str()))
    }

    /// Runs `agent-browser … <args>` in `key`'s tab and returns its `data`, and whether the session's page is gone.
    ///
    /// # Errors
    /// In the answer's `result`: `Missing` when the binary can't be started; `Failed` when there is no window, or the
    /// call times out, answers `{"success": false}` or answers no JSON; `TabGone` when the tab is gone twice.
    pub async fn run(&self, key: &str, args: &[String]) -> SessionAnswer<Value> {
        self.attached(key, Op::Run(args)).await
    }

    /// Runs `args` in the window's owner `session`, under its `config` (`<search dir>/profiles/<n>/agent-browser.json`),
    /// in the search dir, with agent-browser's default timeout.
    ///
    /// # Errors
    /// As `run`.
    pub(crate) async fn run_owner(
        &self,
        session: &str,
        config: &Path,
        args: &[String],
    ) -> Result<Value, BrowserError> {
        *self.owner_config.lock().expect("owner") = Some(config.to_owned());
        self.run_with(session, args, None, false, Via::Owner(config))
            .await
    }

    /// `limits`: cap and wrap the page output (for answers read as text; off where the output is data).
    async fn run_with(
        &self,
        session: &str,
        args: &[String],
        stdin: Option<&str>,
        limits: bool,
        via: Via<'_>,
    ) -> Result<Value, BrowserError> {
        call(&self.bin, session, args, stdin, limits, via).await
    }

    /// Runs `commands` as one `batch --json` (read from stdin, so no value is parsed as a flag) in `key`'s tab and
    /// returns each command's result, and whether the session's page is gone.
    ///
    /// # Errors
    /// As `run`, or when the answer is not one result per command or a command failed.
    pub async fn batch(&self, key: &str, commands: &[Vec<&str>]) -> SessionAnswer<Vec<Value>> {
        let answer = self.attached(key, Op::Batch(commands, true, &[])).await;
        SessionAnswer {
            result: answer.result.map(|v| results(&entries(v))),
            page_gone: answer.page_gone,
        }
    }

    /// Runs `commands` as one `batch --json --bail` in `key`'s tab of the window as last seen, before `until`, and
    /// returns each command's result. Unlike `batch`, it never binds a new tab or asks the owner again: the caller
    /// has another way to its page.
    ///
    /// # Errors
    /// `Timeout` once `until` passes (the call is killed), `TabGone` when the tab is gone, else as `batch`.
    pub async fn batch_once(
        &self,
        key: &str,
        commands: &[Vec<String>],
        until: std::time::Instant,
    ) -> Result<Vec<Value>, BrowserError> {
        let live = self.live(false).await?;
        let config = self.window.attach_config().map_err(BrowserError::Failed)?;
        let session = self.track(key, live.r#gen);
        let via = Via::Tab {
            config: &config,
            cdp: &live.url,
        };
        let cmds: Vec<Vec<&str>> = commands
            .iter()
            .map(|c| c.iter().map(String::as_str).collect())
            .collect();
        let left = until.saturating_duration_since(std::time::Instant::now());
        let input = commands
            .iter()
            .any(|c| c.first().is_some_and(|c| is_input(c)));
        let batch = self.batch_with(&session, &cmds, false, via, &[], true);
        tokio::time::timeout_at(until.into(), async {
            if input {
                self.with_front(&session, via, batch).await
            } else {
                batch.await
            }
        })
        .await
        .unwrap_or(Err(BrowserError::Timeout(left)))
        .map(|entries| results(&entries))
    }

    /// Runs `input` once `session`'s tab is the window's front one, and before any other session raises its own. A
    /// holder that hangs must not stall the rest: after `FRONT_WAIT` a waiter goes on without the lock, as it would
    /// have before the lock. Its raise then takes the front from the session that is typing, so either may lose its
    /// input; the alternative, to skip the raise then, would lose the late session's input instead and let a hung
    /// holder cost every other session its typing.
    async fn with_front<T>(
        &self,
        session: &str,
        via: Via<'_>,
        input: impl std::future::Future<Output = T>,
    ) -> T {
        let _front = tokio::time::timeout(FRONT_WAIT, self.front.lock()).await;
        self.raise(session, via).await;
        input.await
    }

    /// Brings `session`'s own tab to the front: `tab list` names it (the `active` row's `targetId`), and the
    /// window's debug port activates it with `/json/activate/<targetId>`. Never agent-browser's own `tab <id>`: that
    /// also raises the tab, but makes the daemon forget its refs, so the next `click @e1` answers `Unknown ref`
    /// (measured). Best effort: a failed call, or no active row (the tab is gone: the input then fails as `tab_gone`,
    /// and `attached` binds a new one), leaves the input to run as it is; a refused or failed activation is written to
    /// stderr and never fails the call.
    ///
    /// shortcut: this leans on agent-browser 0.41.1's `tab list` marking a session's own tab `active`, and on Chrome
    /// answering `/json/activate/<targetId>` on the debug port. Measured 2026-11-06 (Helium 0.18, one machine): a
    /// click reached the page 3 of 3 times through this code, 2 of 2 through a hand-made activation, and 0 of 3 before.
    /// Test input in a hidden tab again whenever the agent-browser pin moves.
    async fn raise(&self, session: &str, via: Via<'_>) {
        let Via::Tab { cdp, .. } = via else {
            return;
        };
        let list = ["tab".to_owned(), "list".to_owned()];
        let Ok(listing) = self.run_with(session, &list, None, false, via).await else {
            return;
        };
        let target = listing["tabs"]
            .as_array()
            .into_iter()
            .flatten()
            .find(|t| t["active"] == true)
            .and_then(|t| t["targetId"].as_str())
            // The id is pasted into a URL path: Chrome's are hex, nothing else gets through.
            .filter(|id| {
                !id.is_empty()
                    && id
                        .chars()
                        .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
            });
        let (Some(target), Ok(cdp)) = (target, Url::parse(cdp)) else {
            return;
        };
        let (Some(host), Some(port)) = (cdp.host_str(), cdp.port()) else {
            return;
        };
        let Some(http) = self.http.get_or_init(loopback_client) else {
            return;
        };
        let activated = http
            .get(format!("http://{host}:{port}/json/activate/{target}"))
            .timeout(RAISE_TIMEOUT)
            .send()
            .await;
        match activated {
            Ok(r) if r.status().is_success() => {}
            Ok(r) => eprintln!(
                "web-mcp: Chrome did not raise {session}'s tab: HTTP {}",
                r.status()
            ),
            Err(e) => eprintln!(
                "web-mcp: Chrome did not raise {session}'s tab: {}",
                e.without_url()
            ),
        }
    }

    /// `may_fail`: the indices of the commands whose failure doesn't fail the batch; `bail`: agent-browser stops at
    /// the first failed command. Returns each command's entry, `{"command", "success", "result"}` (`result_of` reads
    /// the result), so a caller that let a command fail can tell whether it did.
    async fn batch_with(
        &self,
        session: &str,
        commands: &[Vec<&str>],
        limits: bool,
        via: Via<'_>,
        may_fail: &[usize],
        bail: bool,
    ) -> Result<Vec<Value>, BrowserError> {
        let input = json!(commands).to_string();
        let mut args = vec!["batch".to_owned(), "--json".to_owned()];
        if bail {
            args.push("--bail".to_owned());
        }
        let answer = self
            .run_with(session, &args, Some(&input), limits, via)
            .await?;
        let Value::Array(entries) = answer else {
            return Err(BrowserError::Failed(
                "agent-browser's batch answer is not a list".into(),
            ));
        };
        if let Some(gone) = entries.iter().find(|e| e["code"] == "tab_gone") {
            return Err(BrowserError::TabGone(failure(gone)));
        }
        if let Some((_, bad)) = entries
            .iter()
            .enumerate()
            .find(|(i, e)| e["success"] == false && !may_fail.contains(i))
        {
            return Err(BrowserError::Failed(failure(bad)));
        }
        if entries.len() != commands.len() {
            return Err(BrowserError::Failed(
                "agent-browser's batch answered fewer results than commands".into(),
            ));
        }
        Ok(entries)
    }

    /// The rendered `<body>` of `url` and the URL the browser ended on (redirects included), from one batch in
    /// `key`'s tab within `deadline`. Without a `url` the batch opens nothing: it reads the tab as it is.
    ///
    /// Without `search`: the tab is closed again. With it: the batch waits on `ready_js` first, with `--timeout`
    /// `deadline` less `READ_MARGIN`, so a page that never gets ready (a consent wall, changed markup) times the
    /// wait out and is still read before the deadline: the parser decides what it is. That tab stays open for the
    /// next search unless the batch failed or the deadline passed.
    ///
    /// # Errors
    /// As `batch`, when the deadline passes, or when it answers no HTML or no URL.
    ///
    /// # Panics
    /// When another thread panicked holding the window or session lock.
    pub async fn render(
        &self,
        url: Option<&Url>,
        key: &str,
        search: Option<SearchRun<'_>>,
        deadline: Duration,
    ) -> Result<(String, Url), BrowserError> {
        let read = self.render_read(url, key, search, deadline, None).await?;
        Ok((read.html, read.landed))
    }

    /// `render`, and with a `wait` its two `wait --fn` commands after the `open`, each with `--timeout` half of
    /// `wait.timeout` or of the deadline less `READ_MARGIN`, the lesser (at least 100 ms), then the page's title and the
    /// HTTP status of the tab's navigation, read in the same batch after the URL. A wait that times out, and a failed
    /// status read, fail nothing.
    async fn render_read(
        &self,
        url: Option<&Url>,
        key: &str,
        search: Option<SearchRun<'_>>,
        deadline: Duration,
        wait: Option<Wait<'_>>,
    ) -> Result<Rendered, BrowserError> {
        // Never 0: what agent-browser makes of a zero timeout is unknown.
        let millis = |d: Duration| d.max(Duration::from_millis(100)).as_millis().to_string();
        let room = deadline.saturating_sub(READ_MARGIN);
        let search_ms = millis(room);
        let half_ms = wait.map_or_else(String::new, |w| millis(w.timeout.min(room) / 2));
        let mut cmds: Vec<Vec<&str>> = url.map(|u| vec!["open", u.as_str()]).into_iter().collect();
        let mut may_fail = Vec::new();
        if let Some(s) = &search {
            may_fail.push(cmds.len());
            cmds.push(vec!["wait", "--fn", s.ready_js, "--timeout", &search_ms]);
        }
        if let Some(w) = &wait {
            for _ in 0..2 {
                may_fail.push(cmds.len());
                cmds.push(vec!["wait", "--fn", w.js, "--timeout", &half_ms]);
            }
            cmds.push(vec!["get", "title"]);
        }
        cmds.extend([vec!["get", "html", "body"], vec!["get", "url"]]);
        if wait.is_some() {
            may_fail.push(cmds.len());
            cmds.push(vec!["eval", STATUS_JS]);
        }
        // The HTML is data for the extractor: no output cap, no boundary markers.
        let batch = self.attached(key, Op::Batch(&cmds, false, &may_fail));
        let answer = tokio::time::timeout(deadline, batch)
            .await
            .map_or(Err(BrowserError::Timeout(deadline)), |a| a.result)
            .map(entries);
        // A fetch's tab never outlives the fetch; an engine's stays unless it failed (its page may be stuck).
        if search.is_none() || answer.is_err() {
            let session = self
                .live
                .lock()
                .expect("window")
                .as_ref()
                .map(|l| name(key, l.r#gen));
            let _ = tokio::time::timeout(CLOSE_TIMEOUT, self.close(key)).await;
            if search.is_some()
                && let Some(s) = session
            {
                self.session_gone(&s).await;
            }
        }
        let answer = answer?;
        let field =
            |v: &Value, key: &str| v.as_str().or_else(|| v[key].as_str()).map(str::to_owned);
        // One entry per command, the status read last: with a wait, the last wait, the title, the HTML and the URL
        // are the four before it.
        let n = answer.len() - usize::from(wait.is_some());
        let result = |i: usize| result_of(&answer[i]);
        let html = field(&result(n - 2), "html");
        let landed = field(&result(n - 1), "url").and_then(|u| Url::parse(&u).ok());
        let status = wait
            .is_some()
            .then(|| {
                let v = result(n);
                v.as_u64().or_else(|| v["result"].as_u64())
            })
            .flatten()
            .and_then(|c| u16::try_from(c).ok())
            .filter(|c| *c != 0);
        let title = wait.map_or_else(String::new, |_| {
            field(&result(n - 3), "title").unwrap_or_default()
        });
        let wait_held =
            wait.is_some() && answer[n - 4]["success"] == true && result(n - 4)["result"] != false;
        html.zip(landed)
            .map(|(html, landed)| Rendered {
                html,
                landed,
                status,
                title,
                wait_held,
            })
            .ok_or_else(|| BrowserError::Failed("agent-browser returned no HTML or URL".into()))
    }

    /// Waits, at most 1 s, until agent-browser has removed `session`'s `.pid` and `.sock`: an `open` right after a
    /// `close` fails otherwise (web-mcp-search/findings.md, "Daemon behaviour"). Where they live isn't known: 1 s.
    async fn session_gone(&self, session: &str) {
        let Some(dir) = &self.socket_dir else {
            return tokio::time::sleep(Duration::from_secs(1)).await;
        };
        let files = ["pid", "sock"].map(|ext| dir.join(format!("{session}.{ext}")));
        let until = tokio::time::Instant::now() + Duration::from_secs(1);
        while files.iter().any(|f| f.exists()) && tokio::time::Instant::now() < until {
            tokio::time::sleep(Duration::from_millis(50)).await;
        }
    }

    /// The rendered `<body>` of `url` and the URL the browser ended on (redirects included), from one
    /// batch in a tab of its own that is closed again, within `deadline`. The window starts before the deadline.
    ///
    /// # Errors
    /// As `batch`, or when it answers no HTML or no URL.
    pub async fn rendered_html(
        &self,
        url: &Url,
        deadline: Duration,
    ) -> Result<(String, Url), BrowserError> {
        self.warm().await?;
        self.render(Some(url), &fetch_key(), None, deadline).await
    }

    /// `rendered_html`, after waiting for `wait`'s expression to be true (see `Wait`), with the page's title and the
    /// HTTP status the browser's own load of `url` got. A wait that doesn't hold is no error: `Rendered::wait_held`
    /// says so, and the page is read as it is.
    ///
    /// # Errors
    /// As `rendered_html`; a batch that runs out of the deadline is `Timeout`, which a caller waiting for a check
    /// counts as not cleared.
    pub async fn rendered_page(
        &self,
        url: &Url,
        deadline: Duration,
        wait: Wait<'_>,
    ) -> Result<Rendered, BrowserError> {
        self.warm().await?;
        self.render_read(Some(url), &fetch_key(), None, deadline, Some(wait))
            .await
    }
}

/// A fetch's own tab key, new on every call.
fn fetch_key() -> String {
    static N: AtomicU64 = AtomicU64::new(0);
    format!("{FETCH_PREFIX}{}", N.fetch_add(1, Ordering::Relaxed))
}

/// What `attached` runs in a tab.
#[derive(Clone, Copy)]
enum Op<'a> {
    /// A call's args, its output limited.
    Run(&'a [String]),
    /// A batch's commands, whether its output is limited, and the indices of the commands that may fail.
    Batch(&'a [Vec<&'a str>], bool, &'a [usize]),
}

/// A batch's entries, from `attached`'s answer to an `Op::Batch`.
fn entries(v: Value) -> Vec<Value> {
    match v {
        Value::Array(a) => a,
        v => vec![v],
    }
}

/// The result of a batch entry.
fn result_of(entry: &Value) -> Value {
    entry.get("result").unwrap_or(&entry["data"]).clone()
}

fn results(entries: &[Value]) -> Vec<Value> {
    entries.iter().map(result_of).collect()
}

fn failure(v: &Value) -> String {
    match v.get("error").or_else(|| v.get("message")) {
        Some(Value::String(s)) => s.clone(),
        Some(e) => e.to_string(),
        None => "agent-browser reported a failure".into(),
    }
}

fn resolve_in(name: &str, path: &OsStr, pathext: Option<&str>) -> Option<PathBuf> {
    let exts = pathext
        .into_iter()
        .flat_map(|e| e.split(';'))
        .filter(|e| !e.is_empty());
    let exts: Vec<&str> = std::iter::once("").chain(exts).collect();
    let find = |dir: &Path| {
        exts.iter().find_map(|ext| {
            let p = dir.join(format!("{name}{ext}"));
            p.is_file().then_some(p)
        })
    };
    if name.contains(['/', '\\']) {
        return find(Path::new(""));
    }
    std::env::split_paths(path).find_map(|d| find(&d))
}

/// The fake agent-browser that `cargo nextest run -p web-mcp` (or
/// `cargo build --locked -p web-mcp --bin fake-agent-browser`) puts in the profile folder
/// (`target/debug`). Unit tests can't use `CARGO_BIN_EXE`, so they look in each folder above the test binary: cargo
/// keeps that in `debug/deps/` up to Rust 1.99 and in `debug/build/<package>/<hash>/out/` from 1.100.
///
/// # Panics
///
/// When the fake hasn't been built.
#[cfg(any(test, feature = "test-support"))]
#[must_use]
pub fn fake_agent_browser() -> PathBuf {
    let name = format!("fake-agent-browser{}", std::env::consts::EXE_SUFFIX);
    let exe = std::env::current_exe().unwrap();
    exe.ancestors()
        .skip(1)
        .map(|dir| dir.join(&name))
        .find(|bin| bin.is_file())
        .expect("build the fake first: cargo nextest run -p web-mcp (or cargo build --locked -p web-mcp --bin fake-agent-browser)")
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use super::*;
    use crate::profile::Profiles;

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

    #[test]
    fn resolve_finds_cmd_via_pathext() {
        let dir = std::env::temp_dir().join(format!("web-mcp-resolve-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("agent-browser.CMD"), "").unwrap();
        let path = std::env::join_paths([&dir]).unwrap();
        let got = resolve_in("agent-browser", &path, Some(".COM;.EXE;.CMD"));
        assert_eq!(got, Some(dir.join("agent-browser.CMD")));
        assert_eq!(resolve_in("agent-browser", &path, None), None);
        assert_eq!(resolve_in("nope", &path, Some(".CMD")), None);
    }

    /// The fake agent-browser with a window over a fresh search dir (the extension unpacked, a dummy browser, a
    /// socket dir). The fake logs beside each call's config: the owner's in `profiles/1/calls.jsonl`, attached
    /// calls in `calls.jsonl`.
    fn fake(tag: &str) -> (PathBuf, Browser) {
        let bin = fake_agent_browser();
        let dir =
            std::env::temp_dir().join(format!("web-mcp-browser-{tag}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        let ext = dir.join("extensions/idcac-8f70ab94");
        std::fs::create_dir_all(&ext).unwrap();
        std::fs::write(ext.join("manifest.json"), "{}").unwrap();
        std::fs::create_dir_all(dir.join("sock")).unwrap();
        std::fs::write(dir.join("browser"), "").unwrap();
        let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
        let p = Profiles::new(Some(dir.clone()))
            .unwrap()
            .with_chrome(dir.join("browser"));
        let mut b = Browser::new(&bin.to_string_lossy(), Window::new(Ok(Arc::new(p))));
        b.socket_dir = Some(dir.join("sock"));
        (dir, b)
    }

    fn calls(dir: &Path) -> Vec<Value> {
        std::fs::read_to_string(dir.join("calls.jsonl"))
            .unwrap_or_default()
            .lines()
            .map(|l| serde_json::from_str(l).unwrap())
            .collect()
    }

    fn args(call: &Value) -> Vec<&str> {
        call["args"]
            .as_array()
            .unwrap()
            .iter()
            .map(|a| a.as_str().unwrap())
            .collect()
    }

    fn same_dir(cwd: &Value, dir: &Path) {
        let cwd = PathBuf::from(cwd.as_str().unwrap());
        assert_eq!(cwd.canonicalize().unwrap(), dir.canonicalize().unwrap());
    }

    const READY_JS: &str = "!!(document.querySelector('#r'))";
    const CDP: &str = "ws://127.0.0.1:9222/devtools/browser/1";

    #[test]
    fn check_session_reserves_search() {
        for s in [
            "search-1",
            "web-mcp-search-ab12cd34-brave",
            "web-mcp-fetch-1",
            "window",
        ] {
            assert!(check_session(s).is_err(), "{s}");
        }
        for s in ["research", "searches", "s1", "windows"] {
            assert!(check_session(s).is_ok(), "{s}");
        }
    }

    #[test]
    fn search_calls_drop_agent_browser_env() {
        let mut cmd = Command::new("x");
        let config = Path::new("/srv/search/attach.json");
        let via = Via::Tab {
            config,
            cdp: "ws://127.0.0.1:1/devtools/browser/x",
        };
        let env = [
            ("AGENT_BROWSER_PROXY", "http://127.0.0.1:9"),
            ("agent_browser_headed", "1"),
            ("PATH", "/bin"),
        ]
        .map(|(k, v)| (OsString::from(k), OsString::from(v)));
        isolate(&mut cmd, via, env);
        let set: Vec<_> = cmd.as_std().get_envs().collect();
        assert!(
            set.contains(&(OsStr::new("AGENT_BROWSER_PROXY"), None)),
            "{set:?}"
        );
        assert!(
            set.contains(&(OsStr::new("agent_browser_headed"), None)),
            "{set:?}"
        );
        assert!(
            set.contains(&(
                OsStr::new("AGENT_BROWSER_DEFAULT_TIMEOUT"),
                Some(OsStr::new("8000"))
            )),
            "{set:?}"
        );
        assert!(!set.iter().any(|(k, _)| *k == "PATH"), "{set:?}");
        assert_eq!(
            cmd.as_std().get_current_dir(),
            Some(Path::new("/srv/search"))
        );
        let argv: Vec<_> = cmd.as_std().get_args().collect();
        assert_eq!(
            argv,
            [
                OsStr::new("--cdp"),
                OsStr::new("ws://127.0.0.1:1/devtools/browser/x"),
                OsStr::new("--pin-tab"),
                OsStr::new("--config"),
                config.as_os_str()
            ]
        );
    }

    #[tokio::test]
    async fn owner_calls_run_in_the_search_dir_without_timeout() {
        let (dir, b) = fake("owner");
        let slot = dir.join("profiles/1");
        std::fs::create_dir_all(&slot).unwrap();
        let config = slot.join("agent-browser.json");
        std::fs::write(&config, "{}").unwrap();
        b.run_owner(
            "web-mcp-1-window",
            &config,
            &["open".into(), "about:blank".into()],
        )
        .await
        .unwrap();
        let c = calls(&slot);
        assert_eq!(
            args(&c[0]),
            [
                "--session",
                "web-mcp-1-window",
                "--json",
                "--config",
                config.to_str().unwrap(),
                "open",
                "about:blank"
            ]
        );
        assert_eq!(c[0]["env"], json!({}));
        same_dir(&c[0]["cwd"], &dir);
    }

    #[tokio::test]
    async fn render_search_tolerates_failed_wait() {
        let (dir, b) = fake("wait");
        let url = Url::parse("http://example.com/wait-fail?q=x").unwrap();
        let run = SearchRun { ready_js: READY_JS };
        let (html, landed) = b
            .render(
                Some(&url),
                "search-brave",
                Some(run),
                Duration::from_secs(5),
            )
            .await
            .unwrap();
        assert!(html.contains("Rendered page for"), "{html}");
        assert_eq!(landed, url);
        let c = calls(&dir);
        assert_eq!(c.len(), 1, "a tab that answered stays open: {c:?}");
        let session = name("search-brave", 1);
        let attach = dir.join("attach.json");
        assert_eq!(
            args(&c[0]),
            [
                "--session",
                &session,
                "--json",
                "--cdp",
                CDP,
                "--pin-tab",
                "--config",
                attach.to_str().unwrap(),
                "batch",
                "--json"
            ]
        );
        let batch: Value = serde_json::from_str(c[0]["stdin"].as_str().unwrap()).unwrap();
        assert_eq!(
            batch,
            json!([
                ["open", url.as_str()],
                ["wait", "--fn", READY_JS, "--timeout", "3000"],
                ["get", "html", "body"],
                ["get", "url"]
            ])
        );
        assert_eq!(
            c[0]["env"],
            json!({"AGENT_BROWSER_DEFAULT_TIMEOUT": "8000"})
        );
        same_dir(&c[0]["cwd"], &dir);
    }

    #[tokio::test]
    async fn render_search_without_open_reads_the_tab() {
        let (dir, b) = fake("tab");
        let url = Url::parse("http://example.com/q?x=1").unwrap();
        let run = || SearchRun { ready_js: READY_JS };
        let deadline = Duration::from_secs(5);
        let loaded = b
            .render(Some(&url), "search-bing", Some(run()), deadline)
            .await
            .unwrap();
        let read = b
            .render(None, "search-bing", Some(run()), deadline)
            .await
            .unwrap();
        assert_eq!(read, loaded);
        assert_eq!(read.1, url);
        let c = calls(&dir);
        assert_eq!(c.len(), 2, "no close: {c:?}");
        let batch: Value = serde_json::from_str(c[1]["stdin"].as_str().unwrap()).unwrap();
        assert_eq!(
            batch,
            json!([
                ["wait", "--fn", READY_JS, "--timeout", "3000"],
                ["get", "html", "body"],
                ["get", "url"]
            ])
        );
    }

    #[tokio::test]
    async fn render_closes_on_deadline() {
        let (dir, b) = fake("deadline");
        b.warm().await.unwrap();
        let url = Url::parse("http://example.com/slow").unwrap();
        let run = SearchRun { ready_js: READY_JS };
        let err = b
            .render(
                Some(&url),
                "search-bing",
                Some(run),
                Duration::from_millis(500),
            )
            .await
            .unwrap_err();
        assert!(err.to_string().contains("did not finish"), "{err}");
        let c = calls(&dir);
        assert_eq!(c.len(), 3, "{c:?}");
        let tab = args(&c[1]);
        assert_eq!(tab[tab.len() - 2..], ["tab", "close"]);
        assert!(
            tab.contains(&"--cdp") && tab.contains(&"--pin-tab"),
            "{tab:?}"
        );
        let close = args(&c[2]);
        assert_eq!(close.last(), Some(&"close"));
        assert!(close.contains(&"--config"), "{close:?}");
        assert!(
            !close.contains(&"--cdp") && !close.contains(&"--pin-tab"),
            "{close:?}"
        );
        for call in &c[1..] {
            assert_eq!(
                call["env"],
                json!({"AGENT_BROWSER_DEFAULT_TIMEOUT": "8000"})
            );
            same_dir(&call["cwd"], &dir);
        }
    }

    #[tokio::test]
    async fn close_waits_for_session_files() {
        let (dir, b) = fake("gone");
        b.warm().await.unwrap();
        let sock = dir.join("sock");
        let key = "search-duckduckgo";
        let session = name(key, 1);
        let files = [
            sock.join(format!("{session}.pid")),
            sock.join(format!("{session}.sock")),
        ];
        // A page that hangs past the deadline: the render fails, and its tab is closed.
        let url = Url::parse("http://example.com/slow").unwrap();
        let deadline = Duration::from_millis(300);
        let run = || SearchRun { ready_js: READY_JS };
        for f in &files {
            std::fs::write(f, "").unwrap();
        }
        // Files that never go: the render waits for them, after the deadline and the two closing calls. The
        // wait's own 1 s cap is `session_gone_waits_for_the_files_up_to_a_second`'s.
        let t = std::time::Instant::now();
        b.render(Some(&url), key, Some(run()), deadline)
            .await
            .unwrap_err();
        let capped = t.elapsed();
        assert!(capped >= deadline + Duration::from_secs(1), "{capped:?}");
        assert_eq!(args(calls(&dir).last().unwrap()).last(), Some(&"close"));
    }

    #[tokio::test(start_paused = true)]
    async fn session_gone_waits_for_the_files_up_to_a_second() {
        let (dir, b) = fake("gone-paused");
        let session = name("search-duckduckgo", 1);
        let files = ["pid", "sock"].map(|ext| dir.join("sock").join(format!("{session}.{ext}")));
        for f in &files {
            std::fs::write(f, "").unwrap();
        }
        // Files that stay: the wait gives up after exactly 1 s.
        let t = tokio::time::Instant::now();
        b.session_gone(&session).await;
        assert_eq!(t.elapsed(), Duration::from_secs(1));
        // Files that go after 500 ms end the wait at the next poll, which runs every 50 ms.
        let gone = files.clone();
        tokio::spawn(async move {
            tokio::time::sleep(Duration::from_millis(500)).await;
            for f in &gone {
                std::fs::remove_file(f).unwrap();
            }
        });
        let t = tokio::time::Instant::now();
        b.session_gone(&session).await;
        let waited = t.elapsed();
        assert!(
            (Duration::from_millis(500)..=Duration::from_millis(550)).contains(&waited),
            "{waited:?}"
        );
    }

    #[tokio::test]
    async fn batch_once_bails_and_never_rebinds() {
        let (dir, b) = fake("once");
        b.warm().await.unwrap();
        let owner = dir.join("profiles/1");
        let count =
            |d: &Path, cmd: &[&str]| calls(d).iter().filter(|c| args(c).ends_with(cmd)).count();
        let before = (calls(&dir).len(), count(&owner, &["get", "cdp-url"]));
        std::fs::write(dir.join(format!("{}.gone", name("search-bing", 1))), "").unwrap();
        let cmds = [vec!["eval".to_owned(), "1".to_owned()]];
        let until = std::time::Instant::now() + Duration::from_secs(5);
        let err = b.batch_once("search-bing", &cmds, until).await.unwrap_err();
        assert!(matches!(err, BrowserError::TabGone(_)), "{err}");
        let c = calls(&dir);
        assert_eq!(c.len(), before.0 + 1, "{c:?}");
        assert!(
            args(c.last().unwrap()).ends_with(&["batch", "--json", "--bail"]),
            "{c:?}"
        );
        assert_eq!(count(&dir, &["tab", "new"]), 0);
        assert_eq!(count(&owner, &["get", "cdp-url"]), before.1);
    }

    fn typing() -> [Vec<String>; 2] {
        [
            vec!["click".to_owned(), "#q".to_owned()],
            vec!["press".to_owned(), "Enter".to_owned()],
        ]
    }

    /// Chrome's debug-port HTTP endpoint as the shared stub, answering every request with `status`; the fake
    /// agent-browser reports its port as the window's, so call it before `warm`.
    fn chrome_stub(dir: &Path, status: &str) -> Seen {
        let (url, seen) = stub(vec![reply(status, "", "")], Duration::ZERO);
        // The window's cdp url comes from the owner's call, whose state is its slot's folder.
        let slot = dir.join("profiles/1");
        std::fs::create_dir_all(&slot).unwrap();
        std::fs::write(slot.join("cdp-port"), url.port().unwrap().to_string()).unwrap();
        seen
    }

    /// Input reaches only the front tab (agent-browser#2146): a batch with a `click` or `press` raises the session's
    /// own tab first (found with `tab list`, activated through Chrome's endpoint, never with agent-browser's own
    /// `tab <id>`, which makes it forget its refs); a batch that only reads does not.
    #[tokio::test]
    async fn batch_once_raises_the_tab_only_for_input() {
        let (dir, b) = fake("raise-once");
        let activated = chrome_stub(&dir, "200 OK");
        b.warm().await.unwrap();
        let session = name("search-bing", 1);
        std::fs::write(
            dir.join(format!("{session}.url")),
            "https://www.bing.com/search?q=a",
        )
        .unwrap();
        let until = || std::time::Instant::now() + Duration::from_secs(5);
        let before = calls(&dir).len();
        let read = [vec!["eval".to_owned(), "1".to_owned()]];
        b.batch_once("search-bing", &read, until()).await.unwrap();
        let after_read = calls(&dir).len();
        assert_eq!(after_read, before + 1, "a read raises nothing");
        b.batch_once("search-bing", &typing(), until())
            .await
            .unwrap();
        let c = calls(&dir);
        let tail: Vec<_> = c[after_read..].iter().map(args).collect();
        assert_eq!(tail.len(), 2, "{tail:?}");
        assert!(tail[0].ends_with(&["tab", "list"]), "{tail:?}");
        assert!(
            tail[1].ends_with(&["batch", "--json", "--bail"]),
            "{tail:?}"
        );
        assert_eq!(paths(&activated), [format!("/json/activate/T-t-{session}")]);
    }

    /// Chrome refusing to activate the tab (here a `404`) leaves the input to run as it is.
    #[tokio::test]
    async fn a_refused_raise_does_not_fail_the_input() {
        let (dir, b) = fake("raise-refused");
        let activated = chrome_stub(&dir, "404 Not Found");
        b.warm().await.unwrap();
        let session = name("search-bing", 1);
        std::fs::write(
            dir.join(format!("{session}.url")),
            "https://www.bing.com/search?q=a",
        )
        .unwrap();
        let until = std::time::Instant::now() + Duration::from_secs(5);
        b.batch_once("search-bing", &typing(), until).await.unwrap();
        assert_eq!(paths(&activated).len(), 1);
        assert!(dir.join(format!("{session}.typed")).exists());
    }

    /// Engines start typing together, and raising one tab hides the others: a session's raise and its input are one step,
    /// so another session's raise cannot land before the input is done. With every typing batch taking `DELAY`, two
    /// sessions typing together take twice that if the lock is held through the input, and about once if it is
    /// let go after the raise (the sleeps add up either way, so a slow machine cannot fail the lower bound).
    #[tokio::test]
    async fn input_takes_the_front_tab_one_session_at_a_time() {
        const DELAY: Duration = Duration::from_millis(400);
        let (dir, b) = fake("front");
        let _activated = chrome_stub(&dir, "200 OK");
        b.warm().await.unwrap();
        for key in ["search-bing", "search-brave"] {
            std::fs::write(
                dir.join(format!("{}.url", name(key, 1))),
                "https://example.com/search?q=a",
            )
            .unwrap();
        }
        std::fs::write(dir.join("typedelay"), DELAY.as_millis().to_string()).unwrap();
        let t0 = std::time::Instant::now();
        let until = t0 + Duration::from_secs(5);
        let cmds = typing();
        let before = calls(&dir).len();
        let (x, y) = tokio::join!(
            b.batch_once("search-bing", &cmds, until),
            b.batch_once("search-brave", &cmds, until)
        );
        x.unwrap();
        y.unwrap();
        assert!(t0.elapsed() >= 2 * DELAY, "{:?}", t0.elapsed());
        // The raise is inside the turn: a session's `tab list` (its raise) is followed by its own batch before the
        // other session's raise. With the raise before the lock, both `tab list`s would come first.
        let c = calls(&dir);
        let steps: Vec<(String, &str)> = c[before..]
            .iter()
            .map(args)
            .filter_map(|a| {
                let kind = if a.ends_with(&["tab", "list"]) {
                    "list"
                } else if a.ends_with(&["batch", "--json", "--bail"]) {
                    "batch"
                } else {
                    return None;
                };
                let at = a.iter().position(|x| *x == "--session")?;
                Some((a[at + 1].to_owned(), kind))
            })
            .collect();
        let kinds: Vec<_> = steps.iter().map(|s| s.1).collect();
        assert_eq!(kinds, ["list", "batch", "list", "batch"], "{steps:?}");
        assert_eq!(steps[0].0, steps[1].0, "{steps:?}");
        assert_eq!(steps[2].0, steps[3].0, "{steps:?}");
    }

    #[tokio::test]
    async fn render_reads_a_page_that_never_gets_ready() {
        let (dir, b) = fake("never");
        b.warm().await.unwrap();
        let url = Url::parse("http://example.com/wait-slow").unwrap();
        let run = SearchRun { ready_js: READY_JS };
        let deadline = READ_MARGIN + Duration::from_millis(700);
        let t = std::time::Instant::now();
        let (html, landed) = b
            .render(Some(&url), "search-google", Some(run), deadline)
            .await
            .unwrap();
        assert!(t.elapsed() < deadline, "{:?}", t.elapsed());
        assert!(html.contains("Rendered page for"), "{html}");
        assert_eq!(landed, url);
        let c = calls(&dir);
        let batch: Value = serde_json::from_str(c[0]["stdin"].as_str().unwrap()).unwrap();
        assert_eq!(
            batch[1],
            json!(["wait", "--fn", READY_JS, "--timeout", "700"])
        );
        assert_eq!(c.len(), 1, "a read page keeps its tab: {c:?}");
    }

    /// The wait the tests below hand `rendered_page`.
    const WAIT_JS: &str = "!!(document.readyState !== 'loading')";

    fn wait(timeout: Duration) -> Wait<'static> {
        Wait {
            js: WAIT_JS,
            timeout,
        }
    }

    /// The commands of the batch call `i` of the fake's log sent.
    fn batch_of(call: &Value) -> Value {
        serde_json::from_str(call["stdin"].as_str().unwrap()).unwrap()
    }

    /// The `tab close` calls of the fake's log.
    fn tab_closes(dir: &Path) -> usize {
        calls(dir)
            .iter()
            .filter(|c| args(c).ends_with(&["tab", "close"]))
            .count()
    }

    #[tokio::test]
    async fn waiting_render_reads_the_title_and_whether_the_wait_held() {
        let (dir, b) = fake("waiting");
        std::fs::write(dir.join("shielded.title"), "Just a moment...").unwrap();
        std::fs::write(dir.join("shielded.cleared.html"), "<p>Cleared page</p>").unwrap();
        let url = Url::parse("http://example.com/shielded").unwrap();
        let t = Duration::from_secs(15);
        let held = b
            .rendered_page(&url, Duration::from_secs(30), wait(t))
            .await
            .unwrap();
        assert!(held.wait_held);
        assert_eq!(held.title, "Just a moment...");
        assert_eq!(held.html, "<p>Cleared page</p>");
        assert_eq!(held.landed, url);
        assert_eq!(held.status, Some(200));
        let first = batch_of(&calls(&dir)[0]);
        assert_eq!(
            first,
            json!([
                ["open", url.as_str()],
                ["wait", "--fn", WAIT_JS, "--timeout", "7500"],
                ["wait", "--fn", WAIT_JS, "--timeout", "7500"],
                ["get", "title"],
                ["get", "html", "body"],
                ["get", "url"],
                ["eval", STATUS_JS]
            ])
        );
        let failing = Url::parse("http://example.com/wait-fail").unwrap();
        let unheld = b
            .rendered_page(&failing, Duration::from_secs(30), wait(t))
            .await
            .unwrap();
        assert!(!unheld.wait_held);
        assert_eq!(unheld.title, failing.as_str());
        assert!(unheld.html.contains("Rendered page for"), "{}", unheld.html);
        assert_eq!(tab_closes(&dir), 2, "a fetch's tab never outlives it");
    }

    #[tokio::test]
    async fn waits_share_the_budget() {
        let (dir, b) = fake("budget");
        let url = Url::parse("http://example.com/page").unwrap();
        for (deadline, each) in [
            (Duration::from_secs(30), "7500"),
            (Duration::from_secs(8), "3000"),
            (Duration::from_secs(1), "100"),
        ] {
            b.rendered_page(&url, deadline, wait(Duration::from_secs(15)))
                .await
                .unwrap();
            let batch = batch_of(calls(&dir).iter().rfind(|c| c["stdin"] != "").unwrap());
            for i in [1, 2] {
                assert_eq!(batch[i][4], each, "{deadline:?}: {batch}");
            }
        }
    }

    #[tokio::test]
    async fn render_keeps_todays_batch() {
        let (dir, b) = fake("today");
        let url = Url::parse("http://example.com/page").unwrap();
        b.rendered_html(&url, Duration::from_secs(5)).await.unwrap();
        b.render(Some(&url), "web-mcp-fetch-x", None, Duration::from_secs(5))
            .await
            .unwrap();
        let sent: Vec<Value> = calls(&dir)
            .iter()
            .filter(|c| c["stdin"] != "")
            .map(batch_of)
            .collect();
        let today = json!([
            ["open", url.as_str()],
            ["get", "html", "body"],
            ["get", "url"]
        ]);
        assert_eq!(sent, [today.clone(), today]);
    }

    #[tokio::test]
    async fn timed_out_wait_is_not_held() {
        let (_dir, b) = fake("slow-wait");
        let url = Url::parse("http://example.com/wait-slow").unwrap();
        let deadline = Duration::from_secs(5);
        let t = std::time::Instant::now();
        let read = b.rendered_page(&url, deadline, wait(deadline)).await;
        assert!(t.elapsed() < deadline, "{:?}", t.elapsed());
        match read {
            Ok(r) => assert!(!r.wait_held),
            // The batch itself ran out: `fetch` counts that as not cleared too.
            Err(e) => assert!(matches!(e, BrowserError::Timeout(_)), "{e}"),
        }
    }
}
