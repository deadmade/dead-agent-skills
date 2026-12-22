mod common;

use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::Duration;

use common::{Fixture, Mcp, Resp, is_error, tempdir, text};
use serde_json::{Value, json};
use url::Url;

#[test]
fn lists_four_tools() {
    let project = std::env::temp_dir().join(format!("web-mcp-mcp-{}", std::process::id()));
    std::fs::create_dir_all(&project).unwrap();
    let mut child = Command::new(env!("CARGO_BIN_EXE_web-mcp"))
        .env("CLAUDE_PROJECT_DIR", &project)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let mut stdin = child.stdin.take().unwrap();
    let mut out = BufReader::new(child.stdout.take().unwrap());
    let mut send = |m: Value| writeln!(stdin, "{m}").unwrap();
    send(
        json!({"jsonrpc":"2.0","id":1,"method":"initialize","params":{
        "protocolVersion":"2025-06-18","capabilities":{},
        "clientInfo":{"name":"t","version":"0"}}}),
    );
    let mut line = String::new();
    out.read_line(&mut line).unwrap();
    let init: Value = serde_json::from_str(&line).unwrap();
    let experimental = &init["result"]["capabilities"]["experimental"];
    assert!(experimental["codex/sandbox-state"].is_object(), "{init}");
    assert_eq!(init["result"]["serverInfo"]["name"], "web-mcp");
    send(json!({"jsonrpc":"2.0","method":"notifications/initialized"}));
    send(json!({"jsonrpc":"2.0","id":2,"method":"tools/list"}));
    line.clear();
    out.read_line(&mut line).unwrap();
    let v: Value = serde_json::from_str(&line).unwrap();
    let mut tools = v["result"]["tools"].as_array().unwrap().clone();
    tools.sort_by_key(|t| t["name"].as_str().unwrap().to_string());
    let names: Vec<_> = tools.iter().map(|t| t["name"].as_str().unwrap()).collect();
    assert_eq!(names, ["browser", "fetch", "rows", "search"]);
    let [browser, fetch, rows, search] = [&tools[0], &tools[1], &tools[2], &tools[3]];
    assert_eq!(rows["annotations"]["readOnlyHint"], true);
    assert_eq!(search["annotations"]["readOnlyHint"], true);
    assert_eq!(fetch["annotations"]["readOnlyHint"], true);
    assert_ne!(browser["annotations"]["readOnlyHint"], true);
    assert_eq!(fetch["_meta"]["anthropic/maxResultSizeChars"], 50_000);
    let required = browser["inputSchema"]["required"].as_array().unwrap();
    assert!(required.iter().any(|r| r == "session"));
    let props = &browser["inputSchema"]["properties"];
    assert!(
        props["text"]["description"]
            .as_str()
            .unwrap()
            .contains("scroll"),
        "{props}"
    );
    assert!(
        props["ref"]["description"]
            .as_str()
            .unwrap()
            .contains("@eN"),
        "{props}"
    );
    assert!(search["description"].as_str().unwrap().contains("DOI"));
    assert!(
        fetch["description"]
            .as_str()
            .unwrap()
            .contains("archive path")
    );
    assert!(browser["description"].as_str().unwrap().contains("close"));
    assert!(
        browser["description"]
            .as_str()
            .unwrap()
            .contains("is a bot check: wait, snapshot again, don't reload.")
    );
    for t in [browser, fetch, rows, search] {
        let size =
            t["description"].to_string().len() + t["inputSchema"]["properties"].to_string().len();
        assert!(size < 1200, "{size} bytes of schema for {}", t["name"]);
    }
    drop(stdin);
    child.wait().unwrap();
}

fn page() -> (Fixture, String) {
    let fx = Fixture::start("127.0.0.1");
    // Slow enough that two calls sent together are both under way.
    let page = Resp::new(200, "text/markdown", "# hi\n").delay(Duration::from_millis(300));
    fx.route("/page", vec![page]);
    let url = fx.url("/page");
    (fx, url)
}

fn file_url(dir: &Path) -> String {
    Url::from_file_path(dir).unwrap().into()
}

/// A `fetch` of `url` as Codex sends it, from the folder `cwd`.
fn from_codex(url: &str, cwd: &str) -> Value {
    json!({"name": "fetch", "arguments": {"url": url},
           "_meta": {"codex/sandbox-state": {"sandboxCwd": cwd}}})
}

/// The archive path in a reply's Source line.
fn archived(reply: &Value) -> PathBuf {
    let t = text(reply);
    let (_, rest) = t
        .split_once("archived at ")
        .unwrap_or_else(|| panic!("{t}"));
    rest[..rest.find("). ").unwrap()].into()
}

#[track_caller]
fn assert_saved_in(project: &Path, reply: &Value) {
    let path = archived(reply);
    assert!(path.starts_with(".web"), "{}", path.display());
    assert!(
        project.join(&path).join("page.md").is_file(),
        "{}",
        path.display()
    );
}

#[test]
fn the_folder_codex_names_wins() {
    let ((_fx, url), b) = (page(), tempdir());
    let mut mcp = Mcp::start();
    let r = mcp.call_params(from_codex(&url, &file_url(&b)));
    assert_saved_in(&b, &r);
    assert!(!mcp.project.join(".web").exists());
}

#[test]
fn the_clients_workspace_is_used_without_a_project_variable() {
    let ((_fx, url), b) = (page(), tempdir());
    let mut mcp = Mcp::start_in(tempdir(), &[], json!({"roots": {}}));
    mcp.roots = Some(json!([{"uri": file_url(&b)}]));
    let r = mcp.call("fetch", json!({"url": url}));
    assert_saved_in(&b, &r);
    assert!(!mcp.project.join(".web").exists());
}

#[test]
fn an_unusable_folder_is_skipped() {
    let ((_fx, url), b) = (page(), tempdir());
    let mut mcp = Mcp::start();
    let not_a_file = file_url(&b).replace("file://", "http://localhost");
    for cwd in ["nonsense", &file_url(&b.join("gone")), &not_a_file] {
        let r = mcp.call_params(from_codex(&url, cwd));
        assert_saved_in(&mcp.project, &r);
    }
    assert!(!b.join(".web").exists());
}

#[test]
fn a_folder_with_spaces_is_decoded() {
    let ((_fx, url), b) = (page(), tempdir().join("my pröject"));
    std::fs::create_dir(&b).unwrap();
    let cwd = file_url(&b);
    assert!(cwd.contains("my%20pr%C3%B6ject"), "{cwd}");
    let r = Mcp::start().call_params(from_codex(&url, &cwd));
    assert_saved_in(&b, &r);
}

#[test]
fn an_empty_workspace_list_falls_back() {
    let (_fx, url) = page();
    let mut mcp = Mcp::start_in(tempdir(), &[], json!({"roots": {}}));
    mcp.roots = Some(json!([]));
    let r = mcp.call("fetch", json!({"url": url}));
    assert_saved_in(&mcp.project, &r);
}

#[test]
fn a_client_that_never_answers_still_gets_its_page() {
    let (_fx, url) = page();
    let mut mcp = Mcp::start_in(tempdir(), &[], json!({"roots": {}}));
    let r = mcp.call("fetch", json!({"url": url}));
    assert_saved_in(&mcp.project, &r);
}

#[test]
fn a_project_that_cannot_hold_web_says_so() {
    let ((_fx, url), b) = (page(), tempdir());
    let web = b.join(".web");
    std::fs::write(&web, "mine").unwrap();
    let mut mcp = Mcp::start();
    let mut call = from_codex(&url, &file_url(&b));
    for (tool, args) in [
        ("fetch", json!({"url": url})),
        ("rows", json!({"url": url})),
        ("search", json!({"query": "zebra"})),
        ("search", json!({"query": "zebra", "papers": true})),
    ] {
        call["name"] = tool.into();
        call["arguments"] = args;
        let r = mcp.call_params(call.clone());
        assert!(is_error(&r), "{tool}: {r}");
        assert!(text(&r).contains(web.to_str().unwrap()), "{tool}: {r}");
    }
    assert_eq!(std::fs::read_to_string(&web).unwrap(), "mine");
    assert!(!mcp.project.join(".web").exists());
}

#[test]
fn two_projects_get_their_own_copy() {
    let ((_fx, url), a, b) = (page(), tempdir(), tempdir());
    let calls = [&a, &b].map(|p| ("tools/call".to_owned(), from_codex(&url, &file_url(p))));
    let replies = Mcp::start().requests(calls.into());
    assert_saved_in(&a, &replies[0]);
    assert_saved_in(&b, &replies[1]);
}

/// Started in `/`, which is no project.
#[test]
fn without_a_project_the_reply_gives_the_whole_path() {
    let (_fx, url) = page();
    let mut mcp = Mcp::start_in("/".into(), &[], json!({}));
    let r = mcp.call("fetch", json!({"url": url}));
    let path = archived(&r);
    assert!(
        path.starts_with(mcp.search.join(".web")),
        "{}",
        path.display()
    );
    assert!(path.join("page.md").is_file(), "{}", path.display());
}

#[test]
fn without_a_project_or_a_home_the_call_fails() {
    let (_fx, url) = page();
    let no_home = [
        "WEB_MCP_SEARCH_DIR",
        "XDG_DATA_HOME",
        "HOME",
        "LOCALAPPDATA",
    ]
    .map(|k| (k, String::new()));
    let r = Mcp::start_in("/".into(), &no_home, json!({})).call("fetch", json!({"url": url}));
    assert!(is_error(&r), "{r}");
    assert!(text(&r).contains("no project folder is known"), "{r}");
}
