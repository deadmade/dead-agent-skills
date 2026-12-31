//! Runs one named request of a `.http` file and the requests it references, and masks what comes back.

use std::collections::HashMap;
use std::fmt::Write as _;
use std::ops::Range;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::{Duration, Instant};

use base64::Engine as _;
use base64::engine::general_purpose::STANDARD;
use encoding_rs::{Encoding, UTF_8, WINDOWS_1252};
use reqwest::{Client, Method, StatusCode};
use tokio::task::spawn_blocking;

use crate::extract::{PADDING, credential_values, from_body, within_limits};
use crate::login_page::{Ask, HostFields, Outcome, Pages};
use crate::mask::{Masker, Place, ends_with_escape, escape, maskable};
use crate::parse::{ParsedFile, Part, Request, Source, Text, parse};
use crate::replies::{self, Exchange};
use crate::store::Store;

const REQUEST_TIMEOUT: Duration = Duration::from_secs(30);
const PAGE_WAIT: Duration = Duration::from_secs(50);
const MAX_RESULT: usize = 40_000;
/// Compression makes a large reply cheap to send, and everything after reading it grows with its size.
const MAX_REPLY_BYTES: usize = 32 * 1024 * 1024;
const OUT_OF_TIME: &str = "masking this reply did not finish before the call's deadline.";
const FOUND_LATE: &str = "a later step of this run may have named a secret in this one, and there was no time left to hide it.";
const CALL_AGAIN: &str = "call `run` again";

/// What every run shares.
pub struct Ctx {
    pub http: Client,
    pub store: Arc<Store>,
    pub pages: Pages,
    pub deadline: Duration,
}

impl Ctx {
    /// # Errors
    ///
    /// Returns why the HTTP client cannot be built.
    pub fn new(store: Arc<Store>, pages: Pages) -> Result<Self, String> {
        let http = Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .timeout(REQUEST_TIMEOUT)
            .build()
            .map_err(|e| format!("cannot start the HTTP client: {}", e.without_url()))?;
        let deadline = Duration::from_secs(55);
        Ok(Self {
            http,
            store,
            pages,
            deadline,
        })
    }
}

pub struct RunArgs {
    pub file: PathBuf,
    pub request: String,
    pub retype_login: bool,
}

/// Runs `args.request` and returns readable text, whatever happens.
pub async fn run(ctx: &Ctx, args: RunArgs) -> String {
    let mut masker = Masker::new();
    match go(ctx, &args, &mut masker).await {
        Ok(result) => result,
        Err(why) => masker.apply(&why),
    }
}

async fn go(ctx: &Ctx, args: &RunArgs, masker: &mut Masker) -> Result<String, String> {
    let started = Instant::now();
    let path = args.file.display();
    if !args.file.is_absolute() {
        return Err(format!("`file` must be an absolute path, not {path}"));
    }
    let text =
        std::fs::read_to_string(&args.file).map_err(|e| format!("cannot read {path}: {e}"))?;
    let file = parse(&text).map_err(|e| format!("{path} cannot be run: {e}"))?;
    let chain = order(&file, &args.request)?;
    if let Some(r) = chain
        .iter()
        .find(|r| !r.origin.https && !matches!(r.origin.host.as_str(), "localhost" | "127.0.0.1"))
    {
        return Err(format!(
            "`{}` (line {}) was refused: `{}` needs https; plain http is only for localhost and 127.0.0.1",
            name(r),
            r.line,
            r.origin.host
        ));
    }
    let hosts = hosts(&chain);
    add_typed(ctx, &hosts, masker)?;
    login(ctx, &hosts, args.retype_login, started).await?;
    let mut typed = add_typed(ctx, &hosts, masker)?;
    // Noted before anything is sent: a reply to an earlier request may already carry a later login.
    for request in &chain {
        if let Some(basic) = &request.basic {
            let key = request.origin.login_key();
            if let Some(user) = typed.known(&key, &basic.user)
                && let Some(password) = typed.known(&key, &basic.password)
            {
                add_basic_login(masker, &mut typed, key, &user, &password);
            }
        }
    }
    let sending = Sending {
        ctx,
        file: &args.file,
        started,
        masker,
        typed,
        masked: masked_sources(&file),
        replies: HashMap::new(),
        read_as: vec![UTF_8, WINDOWS_1252],
        ran: Vec::new(),
    };
    Ok(sending.send(&chain).await)
}

fn name(request: &Request) -> &str {
    request.name.as_deref().unwrap_or_default()
}

fn texts(r: &Request) -> impl Iterator<Item = &Text> {
    let basic = r.basic.iter().flat_map(|b| [&b.user, &b.password]);
    std::iter::once(&r.path)
        .chain(r.headers.iter().map(|(_, value)| value))
        .chain(basic)
        .chain(r.body.iter())
}

fn parts(r: &Request) -> impl Iterator<Item = &Part> {
    texts(r).flat_map(|t| &t.0)
}

/// `target` and everything it references, each after the requests it depends on.
fn order<'a>(file: &'a ParsedFile, target: &str) -> Result<Vec<&'a Request>, String> {
    if !file
        .requests
        .iter()
        .any(|r| r.name.as_deref() == Some(target))
    {
        let known: Vec<&str> = file
            .requests
            .iter()
            .map(name)
            .filter(|n| !n.is_empty())
            .collect();
        return Err(format!(
            "no request is named `{target}`; the file names: {}",
            known.join(", ")
        ));
    }
    let mut done = Vec::new();
    visit(file, target, &mut Vec::new(), &mut done)?;
    Ok(done)
}

fn visit<'a>(
    file: &'a ParsedFile,
    target: &str,
    path: &mut Vec<String>,
    done: &mut Vec<&'a Request>,
) -> Result<(), String> {
    if done.iter().any(|r| name(r) == target) {
        return Ok(());
    }
    if path.iter().any(|p| p == target) {
        return Err(format!(
            "these requests reference each other in a cycle: `{}` and `{target}`",
            path.join("`, `")
        ));
    }
    let Some(request) = file.requests.iter().find(|r| name(r) == target) else {
        return Err(format!("no request is named `{target}`"));
    };
    path.push(target.to_string());
    for part in parts(request) {
        if let Part::Reply { request: from, .. } = part {
            if !file.requests.iter().any(|r| name(r) == from) {
                return Err(format!(
                    "`{}` (line {}) references `{from}`, which no request is named",
                    name(request),
                    request.line
                ));
            }
            visit(file, from, path, done)?;
        }
    }
    path.pop();
    done.push(request);
    Ok(())
}

/// Each host and port of the chain, once, with every secret name its requests use.
fn hosts(chain: &[&Request]) -> Vec<HostFields> {
    let mut hosts: Vec<HostFields> = Vec::new();
    for request in chain {
        let key = request.origin.login_key();
        let index = hosts.iter().position(|h| h.host == key).unwrap_or_else(|| {
            hosts.push(HostFields {
                host: key,
                names: Vec::new(),
            });
            hosts.len() - 1
        });
        for part in parts(request) {
            if let Part::Secret(secret) = part
                && !hosts[index].names.contains(secret)
            {
                hosts[index].names.push(secret.clone());
            }
        }
    }
    hosts
}

/// The store as sending began: requests fill from this alone, so what is sent is what is masked.
#[derive(Default)]
struct Typed {
    /// Every value of each `Origin::login_key`, for the check on reply values.
    values: HashMap<String, Vec<String>>,
    /// The value for each `(login key, name)` the chain uses.
    secrets: HashMap<(String, String), String>,
}

impl Typed {
    /// `text` as a request to `key` sends it, or `None` when it needs more than literals and typed
    /// values.
    fn known(&self, key: &str, text: &Text) -> Option<String> {
        text.0
            .iter()
            .map(|part| match part {
                Part::Lit(lit) => Some(lit.as_str()),
                Part::Secret(secret) => self
                    .secrets
                    .get(&(key.to_string(), secret.clone()))
                    .map(String::as_str),
                _ => None,
            })
            .collect()
    }
}

/// Adds a Basic login of `key` to the mask, and its Base64, which it returns, to what a reply must
/// not carry elsewhere.
fn add_basic_login(
    masker: &mut Masker,
    typed: &mut Typed,
    key: String,
    user: &str,
    password: &str,
) -> String {
    masker.add_basic(user, password);
    let token = STANDARD.encode(format!("{user}:{password}"));
    typed.values.entry(key).or_default().push(token.clone());
    token
}

/// Adds every saved value of `hosts` to `masker` and returns them.
fn add_typed(ctx: &Ctx, hosts: &[HostFields], masker: &mut Masker) -> Result<Typed, String> {
    let mut typed = Typed::default();
    for host in hosts {
        let mut values = ctx.store.values(&host.host)?;
        for secret in &host.names {
            if let Some(value) = ctx.store.get(&host.host, secret)? {
                values.push(value.clone());
                typed
                    .secrets
                    .insert((host.host.clone(), secret.clone()), value);
            }
        }
        for value in &values {
            masker.add(value);
        }
        typed.values.insert(host.host.clone(), values);
    }
    Ok(typed)
}

/// The hosts not yet confirmed or lacking a value, each with only the names it lacks.
fn lacking(store: &Store, hosts: &[HostFields]) -> Result<Vec<HostFields>, String> {
    let mut out = Vec::new();
    for h in hosts {
        let names = store.missing(&h.host, &h.names)?;
        if !names.is_empty() || !store.is_confirmed(&h.host)? {
            out.push(HostFields {
                host: h.host.clone(),
                names,
            });
        }
    }
    Ok(out)
}

/// Returns once every host is confirmed and every value saved; any other end is the run's result.
async fn login(
    ctx: &Ctx,
    hosts: &[HostFields],
    retype: bool,
    started: Instant,
) -> Result<(), String> {
    let ask = if retype {
        hosts.to_vec()
    } else {
        lacking(&ctx.store, hosts)?
    };
    if ask.is_empty() {
        return Ok(());
    }
    let shown = ask
        .iter()
        .map(|h| h.host.as_str())
        .collect::<Vec<_>>()
        .join(", ");
    let wait = PAGE_WAIT.min(ctx.deadline.saturating_sub(started.elapsed()));
    match ctx.pages.ask(Ask { hosts: ask }, wait).await {
        Outcome::Saved if lacking(&ctx.store, hosts)?.is_empty() => Ok(()),
        Outcome::Saved => Err(format!(
            "The login page for {shown} was saved, but a value is still missing. Nothing was sent; {CALL_AGAIN}."
        )),
        Outcome::StillOpen if retype => Err(format!(
            "The login page for {shown} is open and waiting for the user. Nothing was sent. Keep `retype_login` on and {CALL_AGAIN} now: that call waits on this page. Without `retype_login` the run skips the page and sends the rejected login again."
        )),
        Outcome::StillOpen => Err(format!(
            "The login page for {shown} is open and waiting for the user. Nothing was sent. Once the user has saved it, {CALL_AGAIN}, without `retype_login`."
        )),
        Outcome::Replaced => Err(format!(
            "The login page for {shown} was replaced by another call's page. Nothing was sent; {CALL_AGAIN}."
        )),
        Outcome::Failed(why) => Err(format!(
            "The login page for {shown} could not finish: {why}. Nothing was sent; ask the user to run this where a browser can open, or to try again."
        )),
    }
}

/// Every `(request, source)` of the file whose value goes out in a header, a Basic field or a SOAP
/// `Header` element. Decided from the whole file, so a login run alone still masks its token.
fn masked_sources(file: &ParsedFile) -> Vec<(String, Source)> {
    let mut found = Vec::new();
    let mut take = |part: &Part| {
        if let Part::Reply { request, source } = part {
            found.push((request.clone(), source.clone()));
        }
    };
    for r in &file.requests {
        let basic = r.basic.iter().flat_map(|b| [&b.user, &b.password]);
        let sent = r.headers.iter().map(|(_, value)| value).chain(basic);
        sent.flat_map(|t| &t.0).for_each(&mut take);
        let mut depth = 0;
        for part in r.body.iter().flat_map(|t| &t.0) {
            match part {
                Part::Lit(lit) => depth = header_depth(lit, depth),
                reply if depth > 0 => take(reply),
                _ => {}
            }
        }
    }
    found
}

/// How many `Header` elements, prefixed or not, are open after `lit`, given `depth` before it.
fn header_depth(lit: &str, mut depth: usize) -> usize {
    for tag in lit.split('<').skip(1) {
        let (closing, tag) = tag.strip_prefix('/').map_or((false, tag), |t| (true, t));
        let name = tag
            .split([' ', '\t', '\n', '>', '/'])
            .next()
            .unwrap_or_default();
        if name.rsplit(':').next() != Some("Header") {
            continue;
        }
        if closing {
            depth = depth.saturating_sub(1);
        } else if !tag.split('>').next().unwrap_or_default().ends_with('/') {
            depth += 1;
        }
    }
    depth
}

struct Reply {
    headers: Vec<(String, String)>,
    body: String,
}

fn read(reply: &Reply, source: &Source) -> Result<String, String> {
    match source {
        Source::Body(path) => from_body(&reply.body, path),
        Source::Header(name) => reply
            .headers
            .iter()
            .find(|(k, _)| k.eq_ignore_ascii_case(name))
            .map(|(_, v)| v.clone())
            .ok_or_else(|| format!("the reply has no header `{name}`")),
    }
}

/// What a request becomes once its tokens are filled in.
struct Outgoing {
    method: Method,
    url: String,
    headers: Vec<(String, String)>,
    body: Option<String>,
}

struct Sending<'a> {
    ctx: &'a Ctx,
    file: &'a Path,
    started: Instant,
    masker: &'a mut Masker,
    typed: Typed,
    masked: Vec<(String, Source)>,
    replies: HashMap<String, Arc<Reply>>,
    /// Every encoding a reply of this run was read in, and the two in which a server may read a request
    /// before it repeats it; headers are always read as UTF-8.
    read_as: Vec<&'static Encoding>,
    ran: Vec<Ran>,
}

/// A request of this run that got its reply, with what masking its file again needs.
struct Ran {
    name: String,
    /// Its line in the result.
    summary: String,
    /// `None` when there is no file, or none with content that could hold a secret.
    saved_to: Option<PathBuf>,
    outgoing: Arc<Outgoing>,
    status: StatusCode,
    /// The mask's `value_count` when the file was written.
    masked_with: usize,
}

impl Sending<'_> {
    /// The returned text is final: reply text in it is masked and the saved paths are left whole.
    async fn send(mut self, chain: &[&Request]) -> String {
        let mut result = String::new();
        for (i, request) in chain.iter().enumerate() {
            let outgoing = self.outgoing(request);
            // Also when filling failed: it may have found a secret before that.
            self.remask_earlier(false).await;
            let outgoing = match outgoing {
                Ok(outgoing) => Arc::new(outgoing),
                Err(why) => return self.stopped(request, &format!("was not sent: {why}")),
            };
            let remaining = self.ctx.deadline.saturating_sub(self.started.elapsed());
            if remaining.is_zero() {
                return self.out_of_time(None, &chain[i..]);
            }
            let answer = match tokio::time::timeout(remaining, self.fetch(&outgoing)).await {
                Err(_) => return self.out_of_time(Some(name(request)), &chain[i + 1..]),
                Ok(Err(e)) => {
                    let reached = if e.is_connect() || e.is_builder() {
                        "It did not reach the carrier"
                    } else {
                        "It may have reached the carrier"
                    };
                    let why = format!("failed: {}. {reached}", reason(e));
                    return self.stopped(request, &why);
                }
                Ok(Ok(answer)) => answer,
            };
            let (status, reply) = answer;
            if let Some(reply) = &reply {
                let encoding = charset(&reply.headers);
                if !self.read_as.contains(&encoding) {
                    self.read_as.push(encoding);
                }
            }
            let Masked {
                reply,
                exchange,
                withheld,
                unread,
            } = self
                .mask(request, outgoing.clone(), status, reply.map(Arc::new))
                .await;
            let saved_to = replies::save(self.file, name(request), &exchange);
            self.remask_earlier(unread).await;
            let saved = match &saved_to {
                Ok(path) => path.display().to_string(),
                Err(why) => format!("not saved: {}", self.masker.apply(why)),
            };
            result = self.report(request, status, &exchange, &saved);
            if withheld {
                return with_unsent(result, &chain[i + 1..]);
            }
            if i + 1 < chain.len() {
                self.ran.push(Ran {
                    name: name(request).to_string(),
                    summary: format!("{}: received, {status}, saved to {saved}", name(request)),
                    saved_to: saved_to.ok(),
                    outgoing,
                    status,
                    masked_with: self.masker.value_count(),
                });
            }
            self.replies.insert(name(request).to_string(), reply);
        }
        result
    }

    /// Hides what the mask has learned since in the files this run saved earlier. They lose their
    /// content when the time is up, or when `unread`: a reply may have named a secret nobody read.
    async fn remask_earlier(&mut self, unread: bool) {
        let count = self.masker.value_count();
        let until = self.started + self.ctx.deadline;
        for ran in &mut self.ran {
            let Some(path) = &ran.saved_to else {
                continue;
            };
            if !unread && ran.masked_with == count {
                continue;
            }
            let masked = match self.replies.get(&ran.name) {
                Some(reply) if !unread => {
                    let (masker, read_as) = (self.masker.clone(), self.read_as.clone());
                    let (outgoing, status, reply) =
                        (ran.outgoing.clone(), ran.status, reply.clone());
                    // From the raw reply: a value masked before could hide the start of a longer one.
                    let job = spawn_blocking(move || {
                        masked_exchange(&masker, &read_as, &outgoing, status, &reply, until)
                    });
                    let done = tokio::time::timeout_at(until.into(), job).await;
                    done.ok().and_then(Result::ok).flatten()
                }
                _ => None,
            };
            let removed = masked.is_none();
            let exchange = masked.unwrap_or_else(|| {
                withheld_exchange(ran.outgoing.method.to_string(), ran.status, FOUND_LATE)
            });
            match replies::rewrite(path, &exchange) {
                Ok(()) if removed => {
                    ran.summary.push_str("; its content was removed, because a later step of this run may have named a secret in it and there was no time left to hide it");
                    ran.saved_to = None;
                }
                Ok(()) => {}
                Err(why) => {
                    let note = format!(
                        "; it may hold a secret found later, because it cannot be written again: {}",
                        self.masker.apply(&why)
                    );
                    // A second secret can fail on the same file.
                    if !ran.summary.ends_with(&note) {
                        ran.summary.push_str(&note);
                    }
                }
            }
            ran.masked_with = count;
        }
    }

    /// Whether `request` carries a typed value, or a reply value that is in the mask.
    fn carries_masked(&self, request: &Request) -> bool {
        parts(request).any(|part| match part {
            Part::Secret(_) => true,
            Part::Reply {
                request: from,
                source,
            } => self
                .replies
                .get(from)
                .and_then(|reply| read(reply, source).ok())
                .is_some_and(|value| held(self.masker, &value)),
            _ => false,
        })
    }

    fn outgoing(&mut self, request: &Request) -> Result<Outgoing, String> {
        let scheme = if request.origin.https {
            "https"
        } else {
            "http"
        };
        let port = request
            .origin
            .port
            .map_or(String::new(), |p| format!(":{p}"));
        let path = self.fill(request, &request.path, Place::Url)?;
        let url = format!("{scheme}://{}{port}{path}", request.origin.host);
        let method = Method::from_bytes(request.method.as_bytes())
            .map_err(|_| format!("`{}` is not a method", request.method))?;
        let mut headers = Vec::new();
        for (key, value) in &request.headers {
            headers.push((key.clone(), self.fill(request, value, Place::Other)?));
        }
        if let Some(basic) = &request.basic {
            let user = self.fill(request, &basic.user, Place::Other)?;
            let password = self.fill(request, &basic.password, Place::Other)?;
            let key = request.origin.login_key();
            let token = add_basic_login(self.masker, &mut self.typed, key, &user, &password);
            headers.push(("Authorization".into(), format!("Basic {token}")));
        }
        let place = body_place(&headers);
        let body = match &request.body {
            Some(text) => Some(self.fill(request, text, place)?),
            None => None,
        };
        Ok(Outgoing {
            method,
            url,
            headers,
            body,
        })
    }

    fn fill(&mut self, request: &Request, text: &Text, place: Place) -> Result<String, String> {
        let key = request.origin.login_key();
        let mut out = String::new();
        let mut digit_values = Vec::new();
        let mut reply_spans = Vec::new();
        for part in &text.0 {
            let value = match part {
                Part::Lit(lit) => {
                    out.push_str(lit);
                    continue;
                }
                Part::Secret(secret) => self
                    .typed
                    .secrets
                    .get(&(key.clone(), secret.clone()))
                    .cloned()
                    .ok_or_else(|| format!("no value is saved for `{secret}`"))?,
                Part::Reply {
                    request: from,
                    source,
                } => {
                    let value = self
                        .replies
                        .get(from)
                        .ok_or_else(|| format!("`{from}` has no reply"))
                        .and_then(|reply| read(reply, source))
                        .map_err(|why| format!("cannot read from `{from}`: {why}"))?;
                    self.refuse_foreign(request, &value)?;
                    self.add_misread(&key, from, &value)?;
                    value
                }
                Part::Guid => new_guid()?,
                Part::Datetime => jiff::Timestamp::now()
                    .strftime("%Y-%m-%dT%H:%M:%S%.3fZ")
                    .to_string(),
                Part::Timestamp => jiff::Timestamp::now().as_second().to_string(),
            };
            let secret = match part {
                Part::Secret(_) => Some(value.as_str()),
                // The server may trim the padding, so the digits count also when the mask holds it.
                Part::Reply { .. } if held(self.masker, &value) => Some(value.trim()),
                _ => None,
            };
            if let Some(secret) = secret
                && maskable(secret)
                && secret.bytes().all(|b| b.is_ascii_digit())
                && let Some(at) = value.find(secret)
            {
                let start = out.len() + escape(&value[..at], place).len();
                digit_values.push(start..start + secret.len());
            }
            let start = out.len();
            out.push_str(&escape(&value, place));
            if place == Place::Url
                && let Part::Reply { request: from, .. } = part
            {
                reply_spans.push((start..out.len(), from));
            }
        }
        // A digit-only value matches only where no digit adjoins it, so one joined to digits needs its whole run masked.
        for span in digit_values {
            for run in digit_runs(&out, span) {
                self.masker.add(run);
            }
        }
        // Reads each segment as the URL parser will, which resolves `.` and `..` before sending.
        let path_end = out.find(['?', '#']).unwrap_or(out.len());
        let mut start = 0;
        for segment in out[..path_end].split(['/', '\\']) {
            let end = start + segment.len();
            let from = reply_spans
                .iter()
                .find(|(span, _)| start <= span.start && span.end <= end);
            start = end + 1;
            let Some((_, from)) = from else {
                continue;
            };
            let mut segment = segment.replace(['\t', '\n', '\r'], "");
            if end == out.len() {
                segment.truncate(segment.trim_end_matches(|c| c <= ' ').len());
            }
            let segment = segment.to_ascii_lowercase().replace("%2e", ".");
            if segment == "." || segment == ".." {
                return Err(format!(
                    "a value from `{from}` would make a part of the address `.` or `..`, which calls another page"
                ));
            }
        }
        Ok(out)
    }

    /// Makes every misread secret in `value`, which is about to be sent, a value of its own, so that
    /// a second misreading of it is known too. A misread login stays a login of `key`. An error
    /// when the deadline passes first: `value`, read from the reply of `from`, must not go unchecked.
    fn add_misread(&mut self, key: &str, from: &str, value: &str) -> Result<(), String> {
        let mut typed_mask = Masker::new();
        for value in self.typed.values.get(key).into_iter().flatten() {
            typed_mask.add(value);
        }
        let mut typed_forms = typed_mask.misread_forms(&self.read_as);
        typed_forms.retain(|form| !typed_mask.holds(form));
        let mut new = Masker::new();
        for form in &typed_forms {
            new.add(form);
        }
        for form in self.masker.misread_forms(&self.read_as) {
            if !self.masker.holds(&form) {
                new.add(&form);
            }
        }
        let found = new
            .into_found(value, self.started + self.ctx.deadline)
            .ok_or_else(|| {
                format!(
                    "checking the value from `{from}` did not finish before the call's deadline"
                )
            })?;
        for form in found {
            self.masker.add(&form);
            if typed_forms.contains(&form)
                && let Some(values) = self.typed.values.get_mut(key)
            {
                values.push(form);
            }
        }
        Ok(())
    }

    /// A reply must not carry what the user typed for another host or port to this one, in any
    /// spelling or read in the wrong character set.
    fn refuse_foreign(&self, request: &Request, value: &str) -> Result<(), String> {
        let key = request.origin.login_key();
        let others = self.typed.values.iter().filter(|(other, _)| **other != key);
        for typed in others.flat_map(|(_, values)| values) {
            let mut masker = Masker::new();
            masker.add(typed);
            let masker = masker.with_misread(&self.read_as);
            if value.contains(typed.as_str()) || masker.apply(value) != value {
                return Err(format!(
                    "a value from a reply holds what the user typed for another host or port, so `{}` must not carry it to {key}",
                    name(request)
                ));
            }
        }
        Ok(())
    }

    /// `None` for a reply over `MAX_REPLY_BYTES` once decompressed.
    async fn fetch(&self, out: &Outgoing) -> Result<(StatusCode, Option<Reply>), reqwest::Error> {
        let mut builder = self.ctx.http.request(out.method.clone(), &out.url);
        for (key, value) in &out.headers {
            builder = builder.header(key, value);
        }
        if let Some(body) = &out.body {
            builder = builder.body(body.clone());
        }
        let mut response = builder.send().await?;
        let status = response.status();
        let headers: Vec<(String, String)> = response
            .headers()
            .iter()
            .map(|(k, v)| {
                (
                    k.to_string(),
                    String::from_utf8_lossy(v.as_bytes()).into_owned(),
                )
            })
            .collect();
        let mut bytes = Vec::new();
        while let Some(chunk) = response.chunk().await? {
            if bytes.len() + chunk.len() > MAX_REPLY_BYTES {
                return Ok((status, None));
            }
            bytes.extend_from_slice(&chunk);
        }
        let body = decode(&headers, &bytes);
        Ok((status, Some(Reply { headers, body })))
    }

    /// Masks a finished exchange on a blocking thread, under what remains of the deadline.
    async fn mask(
        &mut self,
        request: &Request,
        outgoing: Arc<Outgoing>,
        status: StatusCode,
        reply: Option<Arc<Reply>>,
    ) -> Masked {
        let method = outgoing.method.to_string();
        let job = MaskJob {
            masker: self.masker.clone(),
            outgoing,
            status,
            reply,
            sources: self
                .masked
                .iter()
                .filter(|(from, _)| from == name(request))
                .map(|(_, source)| source.clone())
                .collect(),
            scan: self.carries_masked(request),
            read_as: self.read_as.clone(),
            until: self.started + self.ctx.deadline,
        };
        let must_check = job.reply.is_some() && (job.scan || !job.sources.is_empty());
        let remaining = self.ctx.deadline.saturating_sub(self.started.elapsed());
        let done = tokio::time::timeout(remaining, spawn_blocking(move || job.run())).await;
        if let Ok(Ok(Some((masker, masked)))) = done {
            *self.masker = masker;
            return masked;
        }
        Masked {
            reply: Arc::new(withheld_reply(OUT_OF_TIME)),
            exchange: withheld_exchange(method, status, OUT_OF_TIME),
            withheld: true,
            unread: must_check,
        }
    }

    fn ran_first(&self) -> String {
        if self.ran.is_empty() {
            return String::new();
        }
        let lines: Vec<&str> = self.ran.iter().map(|ran| ran.summary.as_str()).collect();
        format!("\nRan first:\n  {}\n", lines.join("\n  "))
    }

    fn report(
        &self,
        request: &Request,
        status: StatusCode,
        exchange: &Exchange,
        saved: &str,
    ) -> String {
        let mut text = format!("`{}`: {status}\nSaved: {saved}\n", name(request));
        text.push_str(&self.ran_first());
        text.push_str("\nHeaders:\n");
        for (key, value) in &exchange.response_headers {
            let _ = writeln!(text, "  {key}: {value}");
        }
        text.push_str("\nBody:\n");
        text.push_str(&exchange.response_body);
        match text.char_indices().nth(MAX_RESULT) {
            Some((at, _)) => {
                text.truncate(at);
                let _ = write!(
                    text,
                    "\n\n[Cut at {MAX_RESULT} characters; the whole reply is in {saved}]"
                );
                text
            }
            None => text,
        }
    }

    fn stopped(&self, request: &Request, what: &str) -> String {
        format!(
            "`{}` (line {}) {}.\n{}",
            name(request),
            request.line,
            self.masker.apply(what),
            self.ran_first()
        )
    }

    /// Tells the agent to call again only when nothing reached a carrier.
    fn out_of_time(&self, in_flight: Option<&str>, not_sent: &[&Request]) -> String {
        if self.ran.is_empty() && in_flight.is_none() {
            return format!("The call ran out of time before anything was sent; {CALL_AGAIN}.");
        }
        let mut text = String::from("The call ran out of time.\n");
        for ran in &self.ran {
            let _ = writeln!(text, "{}", ran.summary);
        }
        if let Some(name) = in_flight {
            let _ = writeln!(
                text,
                "{name}: in flight, no reply yet. It may have completed at the carrier; check before repeating it."
            );
        }
        for request in not_sent {
            let _ = writeln!(text, "{}: not sent", name(request));
        }
        text
    }
}

/// A finished exchange, owning what masking it needs, since a blocking thread can hold no borrow.
struct MaskJob {
    masker: Masker,
    outgoing: Arc<Outgoing>,
    status: StatusCode,
    /// `None` for a reply over `MAX_REPLY_BYTES`.
    reply: Option<Arc<Reply>>,
    /// Where this reply's values that go out in a header are, so the mask knows them before saving.
    sources: Vec<Source>,
    /// Whether to look for values named like credentials.
    scan: bool,
    read_as: Vec<&'static Encoding>,
    until: Instant,
}

/// A reply and its exchange as they may be kept.
struct Masked {
    /// With the body replaced when `withheld`, so nothing later, a reference included, reaches the raw reply.
    reply: Arc<Reply>,
    exchange: Exchange,
    withheld: bool,
    /// Whether the reply had to be checked for secrets and the time ran out first.
    unread: bool,
}

impl MaskJob {
    /// `None` when masking ran out of time; the masker holds this reply's values on `Some`.
    fn run(self) -> Option<(Masker, Masked)> {
        let Self {
            mut masker,
            outgoing,
            status,
            reply,
            sources,
            scan,
            read_as,
            until,
        } = self;
        let outcome = match reply {
            None => Err(format!(
                "this reply is over {} MiB once decompressed.",
                MAX_REPLY_BYTES / (1024 * 1024)
            )),
            Some(reply) => {
                reply_values(&reply, &sources, scan, until).map(|values| (reply, values))
            }
        };
        let (reply, withheld) = match outcome {
            Ok((reply, values)) => {
                for value in &values {
                    masker.add(value);
                }
                (reply, false)
            }
            Err(why) if why == OUT_OF_TIME => return None,
            Err(why) => (Arc::new(withheld_reply(&why)), true),
        };
        let exchange = masked_exchange(&masker, &read_as, &outgoing, status, &reply, until)?;
        Some((
            masker,
            Masked {
                reply,
                exchange,
                withheld,
                unread: false,
            },
        ))
    }
}

/// The values of `reply` the mask must learn, or why the reply is withheld.
fn reply_values(
    reply: &Reply,
    sources: &[Source],
    scan: bool,
    until: Instant,
) -> Result<Vec<String>, String> {
    let mut values = if scan {
        credential_values(&reply.headers, &reply.body)?
    } else {
        Vec::new()
    };
    for source in sources {
        if Instant::now() >= until {
            return Err(OUT_OF_TIME.to_string());
        }
        if let Ok(value) = read(reply, source) {
            // Whole only when it is known like that, so that it counts once, or too short without its padding.
            let cut = value.trim_matches(PADDING);
            if maskable(cut) && !values.contains(&value) {
                values.push(cut.to_owned());
            } else {
                values.push(value);
            }
        }
    }
    within_limits(values)
}

fn withheld_reply(why: &str) -> Reply {
    Reply {
        headers: Vec::new(),
        body: format!(
            "Withheld: {why} The request completed at the carrier, so do not repeat it. Its body and headers were not kept."
        ),
    }
}

/// The exchange of a file that may keep no text. The request's own is left out too: masking it is what
/// there was no time for.
fn withheld_exchange(method: String, status: StatusCode, why: &str) -> Exchange {
    Exchange {
        method,
        url: "(not kept: masking ran out of time)".into(),
        request_headers: Vec::new(),
        request_body: None,
        status: status.as_u16(),
        response_headers: Vec::new(),
        response_body: withheld_reply(why).body,
    }
}

/// Hides what `masker` holds, also in its `misread_forms`. `None` when `until` passes first.
fn masked_exchange(
    masker: &Masker,
    read_as: &[&'static Encoding],
    out: &Outgoing,
    status: StatusCode,
    reply: &Reply,
    until: Instant,
) -> Option<Exchange> {
    let masker = masker.with_misread(read_as);
    let mask = |text: &str| masker.apply_until(text, until);
    let pairs = |list: &[(String, String)]| -> Option<Vec<(String, String)>> {
        list.iter()
            .map(|(k, v)| Some((mask(k)?, mask(v)?)))
            .collect()
    };
    Some(Exchange {
        method: out.method.to_string(),
        url: mask(&out.url)?,
        request_headers: pairs(&out.headers)?,
        request_body: match out.body.as_deref() {
            Some(body) => Some(mask(body)?),
            None => None,
        },
        status: status.as_u16(),
        response_headers: pairs(&reply.headers)?,
        response_body: mask(&reply.body)?,
    })
}

/// The encoding that the `Content-Type` names, else UTF-8.
fn charset(headers: &[(String, String)]) -> &'static Encoding {
    headers
        .iter()
        .find(|(k, _)| k.eq_ignore_ascii_case("content-type"))
        .and_then(|(_, v)| {
            v.split(';').skip(1).find_map(|param| {
                let (key, value) = param.split_once('=')?;
                key.trim()
                    .eq_ignore_ascii_case("charset")
                    .then(|| value.trim().trim_matches('"'))
            })
        })
        .and_then(|label| Encoding::for_label(label.as_bytes()))
        .unwrap_or(UTF_8)
}

/// Decodes as `reqwest`'s `Response::text` does: by `charset`, a byte order mark deciding over it
/// and left out of the text.
fn decode(headers: &[(String, String)], bytes: &[u8]) -> String {
    charset(headers).decode(bytes).0.into_owned()
}

/// Whether `masker` holds `value`, whole or without the spaces an XML reply may pad it with.
fn held(masker: &Masker, value: &str) -> bool {
    [value, value.trim_matches(PADDING), value.trim()]
        .into_iter()
        .any(|v| masker.holds(v))
}

/// The runs of digits around `span`, which holds only digits: from the last escape on, whose digits
/// a server decodes, and the maximal one, for a server that drops the escape's `%`.
fn digit_runs(text: &str, span: Range<usize>) -> [&str; 2] {
    let digit = |c: char| c.is_ascii_digit();
    let before = &text[..span.start];
    let whole = before.trim_end_matches(digit).len();
    let decoded = (whole..=before.len())
        .rev()
        .find(|at| ends_with_escape(&before[..*at]))
        .unwrap_or(whole);
    let end = text.len() - text[span.end..].trim_start_matches(digit).len();
    [&text[decoded..end], &text[whole..end]]
}

/// `result` of a withheld reply, with the requests the chain will not send after it.
fn with_unsent(mut result: String, rest: &[&Request]) -> String {
    if !rest.is_empty() {
        let names: Vec<String> = rest.iter().map(|r| format!("`{}`", name(r))).collect();
        let _ = write!(
            result,
            "\n\nNot sent, because a reference into this withheld reply cannot be read: {}.",
            names.join(", ")
        );
    }
    result
}

/// How a substituted value is escaped in a body, from its `Content-Type`.
fn body_place(headers: &[(String, String)]) -> Place {
    let media = headers
        .iter()
        .find(|(k, _)| k.eq_ignore_ascii_case("content-type"))
        .and_then(|(_, v)| v.split(';').next())
        .map(|m| m.trim().to_ascii_lowercase())
        .unwrap_or_default();
    if media.contains("json") {
        Place::Json
    } else if media.contains("xml") {
        Place::Xml
    } else if media == "application/x-www-form-urlencoded" {
        Place::Form
    } else {
        Place::Other
    }
}

/// `reqwest`'s error text names the URL, which can hold a secret; the causes say why it failed.
fn reason(error: reqwest::Error) -> String {
    let error = error.without_url();
    let mut text = error.to_string();
    let mut cause = std::error::Error::source(&error);
    while let Some(c) = cause {
        let _ = write!(text, ": {c}");
        cause = c.source();
    }
    text
}

fn new_guid() -> Result<String, String> {
    let mut b = [0u8; 16];
    getrandom::fill(&mut b).map_err(|e| format!("cannot make a guid: {e}"))?;
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    let hex = format!("{:032x}", u128::from_be_bytes(b));
    Ok(format!(
        "{}-{}-{}-{}-{}",
        &hex[..8],
        &hex[8..12],
        &hex[12..16],
        &hex[16..20],
        &hex[20..]
    ))
}
