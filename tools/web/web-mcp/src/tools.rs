use rmcp::handler::server::router::tool::ToolRouter;
use rmcp::handler::server::tool::ToolCallContext;
use rmcp::handler::server::wrapper::Parameters;
use rmcp::model::{
    CallToolRequestParams, CallToolResponse, CallToolResult, ContentBlock, Implementation,
    ServerCapabilities, ServerConfig,
};
use rmcp::schemars::{self, JsonSchema};
use rmcp::service::RequestContext;
use rmcp::{ErrorData, RoleServer, ServerHandler, tool, tool_handler, tool_router};
use serde::Deserialize;
use serde_json::{Value, json};

use base64::Engine as _;
use std::sync::atomic::{AtomicU64, Ordering};

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::Duration;

use browser_core::browser;
use url::Url;

use crate::Ctx;
use crate::archive::{Item, with_call_folder};
use crate::fetch::{self, GetOpts, UseBrowser};
use crate::guard::{self, Scan, UNTRUSTED};
use crate::images;
use crate::{pace, papers, rows, search};

static SHOTS: AtomicU64 = AtomicU64::new(0);
const FETCH_DEADLINE: Duration = Duration::from_secs(30);
/// The `_meta` key Codex sends a call's folder in, once the server names it among its experimental capabilities.
const CODEX_STATE: &str = "codex/sandbox-state";
/// The most a call waits for the client's workspace.
const ROOTS_WAIT: Duration = Duration::from_secs(2);

#[derive(Deserialize, JsonSchema)]
#[schemars(crate = "schemars")]
pub struct SearchArgs {
    /// What to look for; with `papers`, a topic, a DOI or an arXiv id.
    pub query: String,
    /// Search scholarly paper APIs instead of the web.
    pub papers: Option<bool>,
    /// Passages to return, 1-20 (default 8).
    pub max_passages: Option<u32>,
    /// Comma-separated engines: google, bing, duckduckgo (the default) and brave (only when named); with papers: scholar, semanticscholar (the paper APIs always run)
    pub engines: Option<String>,
    /// Only results from the last day, week, month or year
    pub since: Option<search::Since>,
}

#[derive(Deserialize, JsonSchema)]
#[schemars(crate = "schemars")]
pub struct FetchArgs {
    /// An http(s) URL; localhost and private addresses are allowed.
    pub url: String,
    /// Also return the page's images (default false).
    pub images: Option<bool>,
}

#[derive(Deserialize, JsonSchema)]
#[schemars(crate = "schemars")]
pub struct RowsArgs {
    /// An http(s) URL; one page per call.
    pub url: String,
    /// Print only this group, 1 or 2.
    pub group: Option<usize>,
    /// A CSS selector for the repeating element, when the guessed groups are wrong; gives one group.
    pub item: Option<String>,
    /// Rows per group, 1-200 (default 30).
    pub limit: Option<usize>,
}

#[derive(Deserialize, JsonSchema)]
#[schemars(crate = "schemars")]
#[serde(rename_all = "snake_case")]
pub enum BrowserAction {
    Open,
    Snapshot,
    Click,
    Fill,
    Type,
    Press,
    Scroll,
    Screenshot,
    Console,
    Network,
    Eval,
    Close,
}

#[derive(Deserialize, JsonSchema)]
#[schemars(crate = "schemars")]
pub struct BrowserArgs {
    /// What to do.
    pub action: BrowserAction,
    /// Your name for this browser, 1-32 letters, digits, `_` or `-`; the same name is the same tab.
    pub session: String,
    /// open: an http(s) URL.
    pub url: Option<String>,
    /// click, fill, type: an `@eN` from the latest snapshot.
    pub r#ref: Option<String>,
    /// fill, type: the text. scroll: `<up|down|left|right> [px]`, default `down`.
    pub text: Option<String>,
    /// press: a key such as `Enter` or `Control+a`.
    pub key: Option<String>,
    /// eval: JavaScript to run in the page.
    pub js: Option<String>,
}

pub struct Server {
    ctx: Arc<Ctx>,
    router: ToolRouter<Self>,
}

fn error(msg: impl Into<String>) -> CallToolResult {
    CallToolResult::error(vec![ContentBlock::text(msg)])
}

/// The argument `name` of `action`, or the tool error that names it.
fn need<'a>(v: Option<&'a String>, action: &str, name: &str) -> Result<&'a String, CallToolResult> {
    v.ok_or_else(|| error(format!("browser {action} needs `{name}`")))
}

/// Like `need`, for a value that lands in agent-browser's argv: one starting with `-` would be read as a flag.
fn plain<'a>(
    v: Option<&'a String>,
    action: &str,
    name: &str,
) -> Result<&'a String, CallToolResult> {
    let v = need(v, action, name)?;
    if v.starts_with('-') {
        return Err(error(format!(
            "browser {action}: `{name}` may not start with `-`"
        )));
    }
    Ok(v)
}

/// agent-browser's `data` as text: strings as they are, other values as JSON; a snapshot's ref table
/// is left out because the tree already shows every ref.
fn show(data: &Value) -> String {
    match data {
        Value::String(s) => s.clone(),
        Value::Object(o) => o
            .iter()
            .filter(|(k, _)| !(*k == "refs" && o.contains_key("snapshot")))
            .map(|(k, v)| match v {
                Value::String(s) if o.len() == 1 || k == "snapshot" || k == "output" => s.clone(),
                Value::String(s) => format!("{k}: {s}"),
                v => format!("{k}: {v}"),
            })
            .collect::<Vec<_>>()
            .join("\n\n"),
        v => v.to_string(),
    }
}

#[allow(clippy::too_many_lines)] // one flat match over the actions
async fn browse(ctx: &Ctx, args: BrowserArgs) -> Result<CallToolResult, CallToolResult> {
    use BrowserAction::{
        Click, Close, Console, Eval, Fill, Network, Open, Press, Screenshot, Scroll, Snapshot, Type,
    };
    let name = match args.action {
        Open => "open",
        Snapshot => "snapshot",
        Click => "click",
        Fill => "fill",
        Type => "type",
        Press => "press",
        Scroll => "scroll",
        Screenshot => "screenshot",
        Console => "console",
        Network => "network",
        Eval => "eval",
        Close => "close",
    };
    browser::check_session(&args.session).map_err(|e| error(format!("browser: {e}")))?;
    let session = ctx.browser.session(&args.session);
    let mut cmd = vec![name.to_owned()];
    // Written by agent-browser into web-mcp's own folder, and removed on every path out.
    let shot = if matches!(args.action, Screenshot) {
        let dir = ctx
            .archives
            .current()
            .and_then(|a| a.scratch())
            .map_err(|e| error(format!("no scratch folder for the screenshot: {e}")))?;
        let n = SHOTS.fetch_add(1, Ordering::Relaxed);
        Some(Scratch(dir.join(format!("{}-{n}.jpg", std::process::id()))))
    } else {
        None
    };
    match args.action {
        Open => {
            let u = need(args.url.as_ref(), name, "url")?;
            let u = Url::parse(u)
                .map_err(|e| error(format!("browser open: {u} is not a URL ({e})")))?;
            if !matches!(u.scheme(), "http" | "https") {
                return Err(error(format!(
                    "browser open takes http(s) URLs only, not {}:",
                    u.scheme()
                )));
            }
            cmd.push(u.into());
        }
        Click => cmd.push(plain(args.r#ref.as_ref(), name, "ref")?.clone()),
        Fill => {
            cmd.push(plain(args.r#ref.as_ref(), name, "ref")?.clone());
            let t = need(args.text.as_ref(), name, "text")?;
            // Batch commands are split like argv, so a leading `-` would still be read as a flag.
            if t.starts_with('-') {
                return Err(error(format!(
                    "browser {name}: text may not start with '-'; agent-browser would read it as a flag"
                )));
            }
            cmd.push(t.clone());
        }
        Type => {
            cmd.push(plain(args.r#ref.as_ref(), name, "ref")?.clone());
            let t = need(args.text.as_ref(), name, "text")?;
            let chars = u64::try_from(t.chars().count()).unwrap_or(u64::MAX);
            if chars == 0 {
                return Err(error("browser type: `text` is empty"));
            }
            // A key every 30-60 ms, shortened so the whole text takes at most 5 s.
            let delay = pace::delay_ms(pace::BROWSER).min(5_000 / chars);
            // `--` ends the options, so text starting with `-` is typed, not read as a flag.
            cmd.extend([
                "--delay".to_owned(),
                delay.to_string(),
                "--".to_owned(),
                t.clone(),
            ]);
        }
        Press => cmd.push(plain(args.key.as_ref(), name, "key")?.clone()),
        Scroll => {
            let t = args.text.as_deref().unwrap_or("down");
            let mut words = t.split_whitespace();
            let dir = words.next().unwrap_or("");
            let px = words.next();
            let ok = matches!(dir, "up" | "down" | "left" | "right")
                && px.is_none_or(|p| p.bytes().all(|b| b.is_ascii_digit()))
                && words.next().is_none();
            if !ok {
                return Err(error(
                    "browser scroll: `text` must be up, down, left or right, optionally followed by a pixel count",
                ));
            }
            cmd.push(dir.to_owned());
            cmd.extend(px.map(str::to_owned));
        }
        // The leading newline keeps the script from ever being read as a flag.
        Eval => cmd.push(format!("\n{}", need(args.js.as_ref(), name, "js")?)),
        Network => cmd.push("requests".into()),
        Screenshot => cmd.extend(
            [
                &*shot
                    .as_ref()
                    .map_or_else(Default::default, |s| s.0.to_string_lossy()),
                "--screenshot-format",
                "jpeg",
                "--screenshot-quality",
                "80",
            ]
            .map(str::to_owned),
        ),
        Snapshot | Console | Close => {}
    }
    let label = &args.session;
    let source = |count: &str| {
        let now = jiff::Timestamp::now();
        format!("Source: agent-browser session {label} ({name}, {now}{count}). {UNTRUSTED}")
    };
    // Free text goes through batch's stdin rather than the call's argv. agent-browser still reads each entry like
    // argv, and only `type` takes a `--` end-of-options marker (0.43.0), so `fill` rejects a leading `-`.
    let data = if matches!(args.action, Fill | Type | Eval) {
        let cmd: Vec<&str> = cmd.iter().map(String::as_str).collect();
        ctx.browser
            .batch(&session, &[cmd])
            .await
            .map(|mut r| r.pop().unwrap_or(Value::Null))
    } else if matches!(args.action, Close) {
        ctx.browser.close(&session).await
    } else {
        ctx.browser.run(&session, &cmd).await
    }
    // A page script's thrown message lands here: guarded like the page text it may quote.
    .map_err(|e| error(guard::reply(&source, &e.to_string(), "", Scan::Keep)))?;
    if !matches!(args.action, Screenshot) {
        // The agent wrote an eval's script, and there is no archived original to recover a removal from.
        let scan = if matches!(args.action, Eval) {
            Scan::Keep
        } else {
            Scan::Remove
        };
        return Ok(CallToolResult::success(vec![ContentBlock::text(
            guard::reply(&source, &show(&data), "", scan),
        )]));
    }
    let source = source("");
    let jpeg = tokio::fs::read(shot.as_ref().map_or(Path::new(""), |s| &s.0))
        .await
        .map_err(|e| error(format!("agent-browser wrote no screenshot: {e}")))?;
    // Shown downscaled like fetch's images; the archive keeps the original.
    let shown = images::downscale(&jpeg, 1024);
    let not_archived = |e| error(format!("could not archive the screenshot: {e}"));
    let archive = ctx.archives.current().map_err(not_archived)?;
    let archived = archive
        .put(Item::Screenshot {
            session: args.session,
            jpeg,
        })
        .await
        .map_err(not_archived)?;
    let path = archive.shown(&archived.path);
    let mut content = vec![ContentBlock::text(format!(
        "{source}\n\nScreenshot archived at {path}"
    ))];
    match shown {
        Ok((bytes, mime)) => content.push(ContentBlock::image(
            base64::engine::general_purpose::STANDARD.encode(bytes),
            mime,
        )),
        // The full-size image could blow the token budget, so it is not sent.
        Err(e) => {
            content[0] = ContentBlock::text(format!(
                "{source}\n\nScreenshot archived at {path}\n\n(Not shown: it could not be downscaled: {e})"
            ));
        }
    }
    Ok(CallToolResult::success(content))
}

/// A file agent-browser writes for us; gone when this drops, whichever way the call ended.
struct Scratch(std::path::PathBuf);

impl Drop for Scratch {
    fn drop(&mut self) {
        let _ = std::fs::remove_file(&self.0);
    }
}

impl Server {
    #[must_use]
    pub fn new(ctx: Arc<Ctx>) -> Self {
        let mut router = Self::tool_router();
        if let Some(fetch) = router.map.get_mut("fetch") {
            // Claude Code's per-tool cap on result size; whole pages need more than the default.
            let meta = json!({"anthropic/maxResultSizeChars": fetch::FETCH_CAP});
            fetch.attr.meta = serde_json::from_value(meta).ok();
        }
        Self { ctx, router }
    }

    /// The project folder the harness names for this call, if it exists: Codex sends it along; a client with a
    /// workspace, asked only when `CLAUDE_PROJECT_DIR` is unset, answers it (at each call: Antigravity has none yet at
    /// startup).
    #[allow(deprecated)] // MCP deprecates roots, but Antigravity names its workspace no other way
    async fn call_folder(&self, context: &RequestContext<RoleServer>) -> Option<PathBuf> {
        let folder = |uri: &str| {
            let url = Url::parse(uri).ok().filter(|u| u.scheme() == "file")?;
            url.to_file_path().ok().filter(|dir| dir.is_dir())
        };
        let state = context.meta.get(CODEX_STATE);
        let sent = state.and_then(|s| folder(s["sandboxCwd"].as_str()?));
        if sent.is_some() || self.ctx.cfg.project.is_some() {
            return sent;
        }
        context.client_capabilities()?.roots?;
        let roots = context.peer.list_roots();
        let listed = tokio::time::timeout(ROOTS_WAIT, roots).await.ok()?.ok()?;
        folder(&listed.roots.first()?.uri)
    }
}

#[tool_router]
impl Server {
    #[tool(
        description = "Search the web through Google, Bing and DuckDuckGo (Brave when engines names it), read in web-mcp's own browser; returns ranked passages and snippets with sources. With papers: true it searches OpenAlex and arXiv (Crossref for DOIs), Google Scholar and Semantic Scholar instead and recognises DOIs and arXiv ids. Optional engines and since (day, week, month, year) narrow it. For one site, put site:example.com in the query.",
        annotations(read_only_hint = true)
    )]
    async fn search(
        &self,
        Parameters(args): Parameters<SearchArgs>,
        request: RequestContext<RoleServer>,
    ) -> CallToolResult {
        let papers = args.papers == Some(true);
        let filter = match search::filter(args.engines.as_deref(), args.since, papers) {
            Ok(f) => f,
            Err(e) => return error(e),
        };
        if papers {
            let out = match papers::search(&self.ctx, &args.query, &filter, &request).await {
                Ok(out) => out,
                Err(e) => return error(guard::strip(&e.to_string())),
            };
            let text = out.to_string();
            return if out.papers.is_empty() && !out.failed.is_empty() {
                error(text)
            } else {
                CallToolResult::success(vec![ContentBlock::text(text)])
            };
        }
        let n = args.max_passages.map_or(8, |n| n.clamp(1, 20)) as usize;
        match search::web(&self.ctx, &args.query, n, &filter, &request).await {
            Ok(text) => CallToolResult::success(vec![ContentBlock::text(text)]),
            Err(e) => error(guard::strip(&e.to_string())),
        }
    }

    #[tool(
        description = "Fetch one http(s) page, PDF or JSON document as markdown or text, localhost included. A long page returns its start plus an archive path under .web/ to read the rest. A public site's HTTP 403 or 503 or bot check is loaded once in the browser, which waits up to 15 s for a check to clear; a check page is never returned. A page that looks empty without JavaScript is re-rendered there too; use the browser tool only to interact with a page or when the content you need is still missing.",
        annotations(read_only_hint = true)
    )]
    async fn fetch(&self, Parameters(args): Parameters<FetchArgs>) -> CallToolResult {
        let url = match Url::parse(&args.url) {
            Ok(u) if matches!(u.scheme(), "http" | "https") => u,
            _ => return error(format!("{} is not an http(s) URL", args.url)),
        };
        let images = args.images.unwrap_or(false);
        let opts = GetOpts {
            use_browser: UseBrowser::OnRefusal,
            images,
            allow_private: true, // the user's own localhost sites are fair game
        };
        let failed = |e: &str| error(guard::strip(&format!("Fetching {url} failed: {e}")));
        let archive = match self.ctx.archives.current() {
            Ok(a) => a,
            Err(e) => return failed(&e.to_string()),
        };
        match fetch::get(&self.ctx, &url, FETCH_DEADLINE, opts).await {
            Ok(f) => fetch::render(&archive, &f, images).await,
            Err(e) => failed(&e.to_string()),
        }
    }

    #[tool(
        description = "Open one http(s) page in web-mcp's browser and return its two largest groups of repeating items (ads, products, search hits) as numbered rows: text plus link. The page is archived under .web/. If the guessed group is wrong, pass `item`, a CSS selector.",
        annotations(read_only_hint = true)
    )]
    async fn rows(&self, Parameters(args): Parameters<RowsArgs>) -> CallToolResult {
        let url = match Url::parse(&args.url) {
            Ok(u) if matches!(u.scheme(), "http" | "https") => u,
            _ => return error(format!("{} is not an http(s) URL", args.url)),
        };
        if let Err(e) = self.ctx.archives.current() {
            return error(guard::strip(&e.to_string()));
        }
        let limit = args.limit.unwrap_or(30);
        match rows::run(&self.ctx, &url, args.group, args.item.as_deref(), limit).await {
            Ok(text) => CallToolResult::success(vec![ContentBlock::text(text)]),
            Err(e) => error(guard::strip(&e)),
        }
    }

    #[tool(
        description = "Drive a tab of web-mcp's browser window through agent-browser. Each `session` is its own tab; close it when done. Per action: open needs url; snapshot lists the page with @eN refs; click needs ref; fill and type need ref and text; press needs key; scroll takes text = <up|down|left|right> [px]; eval needs js; screenshot, console, network and close need nothing more. A ref is an @eN from the latest snapshot. A 'Just a moment...' page is a bot check: wait, snapshot again, don't reload."
    )]
    async fn browser(&self, Parameters(args): Parameters<BrowserArgs>) -> CallToolResult {
        browse(&self.ctx, args).await.unwrap_or_else(|e| e)
    }
}

#[allow(clippy::unused_async_trait_impl)]
#[tool_handler(router = self.router)]
impl ServerHandler for Server {
    fn get_info(&self) -> ServerConfig {
        let experimental = BTreeMap::from([(CODEX_STATE.to_owned(), serde_json::Map::new())]);
        ServerConfig::new(
            ServerCapabilities::builder()
                .enable_experimental_with(experimental)
                .enable_tools()
                .build(),
        )
        .with_server_info(Implementation::new("web-mcp", env!("CARGO_PKG_VERSION")))
    }

    async fn call_tool(
        &self,
        request: CallToolRequestParams,
        context: RequestContext<RoleServer>,
    ) -> Result<CallToolResponse, ErrorData> {
        let dir = self.call_folder(&context).await;
        let call = ToolCallContext::new(self, request, context);
        with_call_folder(dir, self.router.call(call)).await
    }
}
