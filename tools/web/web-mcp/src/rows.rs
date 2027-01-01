//! Finds a rendered page's repeating sibling groups and prints them as numbered rows.

use std::cmp::Reverse;
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use std::fmt::Write as _;
use std::time::Duration;

use browser_core::browser::{BrowserError, Wait};
use dom_query::{Document, Matcher, NodeData, NodeId, NodeRef};
use url::Url;

use crate::Ctx;
use crate::bot_check;
use crate::fetch::resolves_private;
use crate::guard::{self, Scan, UNTRUSTED};
use crate::papers::collapse;
use crate::search::keep_page;

/// A group needs this many like siblings, each with at least `MIN_TEXT` characters of text.
const MIN_ITEMS: usize = 6;
const MIN_TEXT: usize = 16;
/// Each item's text is counted up to this many characters; collecting it stops there.
const SCORE_CAP: usize = 400;
/// The most nodes one `rows` call walks to read text and find links: a hostile page of deep nesting holds no text to
/// stop `text_of` early, so without it the walk under every child costs depth times nodes.
// shortcut: a page that spends it reads as having no text or links past that point; the captured pages use 10 to 17
// visits per node, so raise it if a real page with over 60,000 elements loses groups.
const VISITS: usize = 1_000_000;
const ROW_CHARS: usize = 200;
const KIND_CHARS: usize = 80;
/// Markup that can format a part of a word. Not `span`, `a`, `s`, `del`, `small`, `sup` or `sub`, which hold fields of
/// their own, such as an old price.
const IN_WORD: [&str; 6] = ["b", "i", "em", "strong", "u", "mark"];
const GROUPS_RETURNED: usize = 2;
/// The reply stays near this many characters: the source line, the rows and, in `FRAME`, the lines around them.
const REPLY_CHARS: usize = 12_000;
/// Room kept for the `Group` and `Showing` lines, which `render` prints on top of its budget.
const FRAME: usize = 400;
const MAX_LIMIT: usize = 200;
/// The gap between pages to one host.
const GAP: Duration = Duration::from_secs(1);
/// The largest page `rows` parses.
const MAX_HTML: usize = 4 * 1024 * 1024;
const NOT_SHOWN: &str = "script, style, template, noscript, [hidden], [aria-hidden=\"true\"]";

/// True once the page has settled, but for the rule on check titles, which `run` adds from `bot_check::CLEARED`:
/// neither its number of elements nor the length of its text has changed for 1.5 s, its load event is at least 2.5 s
/// ago, and it shows at least 200 characters. It keeps what it saw last on `window`, so a reload starts it afresh. It
/// must not end in `;` (see `Wait::js`).
const SETTLED: &str = r"(() => {
  const w = window, t = performance.now(), b = document.body;
  const load = performance.getEntriesByType('navigation')[0]?.loadEventEnd;
  const seen = b ? b.getElementsByTagName('*').length + ':' + b.textContent.length : '';
  if (w.__rowsSeen !== seen) { w.__rowsSeen = seen; w.__rowsSince = t; return false; }
  return load > 0 && t - load >= 2500 && t - w.__rowsSince >= 1500 && b.innerText.trim().length >= 200;
})()";
/// How long a page may take to settle, as two waits of half each (see `Wait::timeout`).
const SETTLE_WAIT: Duration = Duration::from_secs(8);
const UNSETTLED: &str =
    "(The page had not settled when it was read, so this list may be incomplete.)";

pub struct Row {
    pub text: String,
    pub link: Option<Url>,
}

pub struct Group {
    pub kind: String,
    pub rows: Vec<Row>,
}

/// A group of like siblings before it is chosen: its parent, its items with their text and whether that stopped
/// early (see `text_of`), and its score.
struct Candidate<'a> {
    kind: String,
    parent: NodeRef<'a>,
    items: Vec<(NodeRef<'a>, String, bool)>,
    score: usize,
    /// The score without the link share, to order groups when links give no difference.
    volume: usize,
}

/// The `rows` tool: opens `url` in a throwaway tab, waits until it has settled, archives the page and prints its
/// repeating groups.
///
/// # Errors
/// For arguments out of range, an invalid `item` selector, or a page that did not render.
pub async fn run(
    ctx: &Ctx,
    url: &Url,
    group: Option<usize>,
    item: Option<&str>,
    limit: usize,
) -> Result<String, String> {
    if group.is_some_and(|g| !(1..=GROUPS_RETURNED).contains(&g)) {
        return Err("`group` must be 1 or 2".into());
    }
    if !(1..=MAX_LIMIT).contains(&limit) {
        return Err(format!("`limit` must be 1 to {MAX_LIMIT}"));
    }
    item.map(matcher).transpose()?; // a typo costs no page load
    let js = format!("{} && {SETTLED}", bot_check::CLEARED);
    let wait = Wait {
        js: &js,
        timeout: SETTLE_WAIT,
    };
    // Looked up before the load, so that the page can't change the answer by loading first.
    let asked_private = resolves_private(url).await;
    let read = {
        let _slot = ctx.limits.acquire_with(url, GAP).await;
        ctx.browser
            .rendered_page(url, ctx.browser.fallback_deadline, wait)
            .await
    };
    let page = read.map_err(|e| match e {
        BrowserError::Timeout(_) => {
            format!("{url} did not render: {e}. The page is probably still loading.")
        }
        e => format!("{url} did not render: {e}"),
    })?;
    let (html, landed) = (page.html, page.landed);
    let notes = if page.wait_held { "" } else { UNSETTLED };
    // A requested private address is read, as `fetch` does; a public one must not land on one. A failed lookup is
    // unknown (ADR 0029): only a landing that is clearly private is then refused.
    if matches!(
        (asked_private, resolves_private(&landed).await),
        (Some(false), Some(true) | None) | (None, Some(true))
    ) {
        return Err(format!(
            "{url} redirected to a non-public address; not read"
        ));
    }
    if html.len() > MAX_HTML {
        return Err("page too large to read as rows".into());
    }
    let at = match keep_page(ctx, url.clone(), landed.clone(), html.clone()).await {
        Ok(path) => format!("archived at {path}"),
        Err(not_archived) => not_archived,
    };
    // Both parses on the blocking pool: a big page would hold up the runtime's other requests.
    let (landed, groups, empty) = {
        let item = item.map(str::to_owned);
        tokio::task::spawn_blocking(move || {
            let groups = find_groups(&html, &landed, item.as_deref());
            let empty = matches!(&groups, Ok(g) if g.is_empty()).then(|| no_groups(&html));
            (landed, groups, empty)
        })
        .await
        .map_err(|e| format!("{url} could not be read: {e}"))?
    };
    let groups = groups?;
    let now = jiff::Timestamp::now();
    let source =
        |count: &str| format!("Source: {landed} (fetched {now}, {at}{count}). {UNTRUSTED}");
    if let Some((heading, chars)) = empty {
        let hint = match item {
            Some(sel) => format!("Your `item` selector {sel:?} matched nothing; check it, and whether the page is still loading."),
            None => "Try `item`, a CSS selector for the repeating element, or check whether the page is still loading.".into(),
        };
        // It quotes the page's heading, so it is guarded like the rows.
        let found =
            format!("No repeating group found. {heading}. Page text: {chars} characters. {hint}");
        return Ok(guard::reply(&source, &found, notes, Scan::Remove));
    }
    if let Some(g) = group.filter(|g| *g > groups.len()) {
        let only = if item.is_some() {
            "with `item` only group 1 exists"
        } else {
            "only group 1 was found"
        };
        return Err(format!("group {g} does not exist: {only}"));
    }
    let budget = REPLY_CHARS.saturating_sub(FRAME + source("").chars().count());
    Ok(guard::reply(
        &source,
        &render(&groups, group, limit, budget),
        notes,
        Scan::Remove,
    ))
}

fn matcher(sel: &str) -> Result<Matcher, String> {
    Matcher::new(sel).map_err(|_| format!("invalid item selector {sel:?}"))
}

/// What a page without groups shows instead: its first heading and the length of its visible text.
fn no_groups(html: &str) -> (String, usize) {
    let doc = Document::from(html);
    doc.select(NOT_SHOWN).remove();
    // The browser read is the body, so a page has no `<title>` here: the first heading names it.
    let heading: String = doc
        .select("h1")
        .nodes()
        .first()
        .map(|h| collapse(&h.text()))
        .unwrap_or_default()
        .chars()
        .take(ROW_CHARS)
        .collect();
    let heading = if heading.is_empty() {
        "No heading".to_owned()
    } else {
        format!("Heading: {heading:?}")
    };
    (
        heading,
        collapse(&doc.select("body").text()).chars().count(),
    )
}

/// The two largest repeating groups of `html`, largest first; with `item`, the matches of that selector alone.
pub fn find_groups(html: &str, base: &Url, item: Option<&str>) -> Result<Vec<Group>, String> {
    let item = item.map(matcher).transpose()?;
    let doc = Document::from(html);
    let hidden = doc.select(NOT_SHOWN);
    for node in hidden.nodes() {
        // an empty text in its place keeps the texts around it apart (see `same_word`)
        node.insert_before(&doc.tree.new_text(""));
    }
    hidden.remove();
    let link =
        Matcher::new("a[href]:not([href=\"\"]):not([href^=\"#\"])").expect("static selector");
    let mut budget = VISITS;
    if let Some(matcher) = item {
        let found = doc.select_matcher(&matcher);
        let nodes = found.nodes();
        let items: Vec<_> = nodes
            .iter()
            .map(|n| {
                let (text, stopped_early) = text_of(n, &mut budget);
                (*n, text, stopped_early)
            })
            .collect();
        return Ok(nodes
            .first()
            .map(|first| group(kind_of(first), items.into_iter(), &link, base, &mut budget))
            .into_iter()
            .collect());
    }
    let mut found = candidates(&doc, &link, &mut budget);
    drop_wrapped(&mut found);
    found.sort_by_key(|c| Reverse((c.score, c.volume)));
    Ok(found
        .into_iter()
        .take(GROUPS_RETURNED)
        .map(|c| group(c.kind, c.items.into_iter(), &link, base, &mut budget))
        .collect())
}

/// Prints `groups` (or only group `pick`, counted from 1) as numbered rows: at most `limit` per group. The
/// printed rows stay within `budget` characters, each whole; the group and `Showing` lines come on top.
pub fn render(groups: &[Group], pick: Option<usize>, limit: usize, budget: usize) -> String {
    let mut out = String::new();
    let mut used = 0;
    let shown = groups
        .iter()
        .enumerate()
        .filter(|(i, _)| pick.is_none_or(|p| p == i + 1));
    for (i, g) in shown {
        // a page picks the class names, so the kind is cut
        let kind: String = g.kind.chars().take(KIND_CHARS).collect();
        let head = format!("Group {}: {} items ({kind})\n", i + 1, g.rows.len());
        let mut body = String::new();
        let mut printed = 0;
        for (n, row) in g.rows.iter().take(limit).enumerate() {
            let mut line = format!("{}. {}", n + 1, row.text);
            if let Some(link) = &row.link {
                let _ = write!(line, " | {link}");
            }
            line.push('\n');
            if used + line.chars().count() > budget {
                break;
            }
            used += line.chars().count();
            body.push_str(&line);
            printed += 1;
        }
        if printed == 0 && !out.is_empty() {
            break;
        }
        out.push_str(&head);
        out.push_str(&body);
        let _ = writeln!(out, "Showing {printed} of {}.\n", g.rows.len());
    }
    out.trim_end().to_owned()
}

fn group<'a>(
    kind: String,
    items: impl Iterator<Item = (NodeRef<'a>, String, bool)>,
    link: &Matcher,
    base: &Url,
    budget: &mut usize,
) -> Group {
    let rows = items
        .map(|(n, text, stopped_early)| Row {
            text: shorten(&text, stopped_early),
            link: std::iter::once(n)
                .chain(n.descendants_it())
                .take_while(|_| spend(budget))
                .filter(|a| a.is_match(link))
                .filter_map(|a| base.join(a.attr("href")?.trim()).ok())
                .find(|u| matches!(u.scheme(), "http" | "https")),
        })
        .collect();
    Group { kind, rows }
}

/// `text` (words with one space between them) in at most `ROW_CHARS` characters: a longer one loses its middle, as an
/// item's price often comes last. One that `stopped_early` was not read to its item's end and gets a mark there.
fn shorten(text: &str, stopped_early: bool) -> String {
    const START: usize = 130;
    const CUT_MARK: &str = " … ";
    const END_MARK: &str = " …";
    /// A cut gives up at most this many characters to fall between two words.
    const NEAR: usize = 40;
    let (text, room, whole) = if stopped_early {
        let room = ROW_CHARS - END_MARK.chars().count();
        match text.rsplit_once(' ') {
            // the last word may be half a price
            Some((words, last)) if last.chars().count() <= NEAR => (words, room, true),
            _ => (text, room, false),
        }
    } else {
        (text, ROW_CHARS, true)
    };
    let chars: Vec<char> = text.chars().collect();
    let len = chars.len();
    // the text up to a cut at `at`, or at the last space shortly before it
    let start = |at: usize| -> String {
        let space = (at - NEAR..=at).rev().find(|&i| chars[i] == ' ');
        chars[..space.unwrap_or(at)].iter().collect()
    };
    let mut row = if len <= room {
        text.to_owned()
    } else if whole {
        let from = len - (room - START - CUT_MARK.chars().count());
        // a space right before `from` means that the cut already falls between two words
        let space = (from - 1..from + NEAR).find(|&i| chars[i] == ' ');
        let end: String = chars[space.map_or(from, |i| i + 1)..].iter().collect();
        format!("{}{CUT_MARK}{end}", start(START))
    } else {
        start(room)
    };
    // the page's own "…" at the end already says it
    if stopped_early && !row.ends_with('…') {
        row.push_str(END_MARK);
    }
    row
}

/// Whether `node` is a link (an `a[href]` that is not empty or only a `#` anchor) or holds one.
fn has_link(node: &NodeRef, link: &Matcher, budget: &mut usize) -> bool {
    std::iter::once(*node)
        .chain(node.descendants_it())
        .take_while(|_| spend(budget))
        .any(|n| n.is_match(link))
}

/// The element and its first two sorted classes, such as `DIV.card.galleryview__item`.
fn kind_of(node: &NodeRef) -> String {
    let tag = node.node_name().unwrap_or_default().to_uppercase();
    let class = node.class().unwrap_or_default();
    let mut classes: Vec<&str> = class.split_whitespace().collect();
    classes.sort_unstable();
    classes
        .iter()
        .take(2)
        .fold(tag, |kind, c| format!("{kind}.{c}"))
}

/// Takes one visit from `budget`; false once it is spent.
fn spend(budget: &mut usize) -> bool {
    spend_n(budget, 1)
}

fn spend_n(budget: &mut usize, n: usize) -> bool {
    *budget = budget.saturating_sub(n);
    *budget > 0
}

/// Adds the words of `text` to `out` (`len` characters long) until `SCORE_CAP`; true once it is full. With `glue` the
/// first word continues the last one of `out`.
fn push_words(text: &str, glue: bool, out: &mut String, len: &mut usize) -> bool {
    for (i, word) in text.split_whitespace().enumerate() {
        // the separator is only worth pushing when a character can follow it
        if *len > 0 && !(glue && i == 0) {
            if *len + 1 >= SCORE_CAP {
                return true;
            }
            out.push(' ');
            *len += 1;
        }
        for c in word.chars() {
            if *len >= SCORE_CAP {
                return true;
            }
            out.push(c);
            *len += 1;
        }
    }
    false
}

/// Whether only `IN_WORD` markup lies between two text nodes that touch without whitespace, as in `Mon<b>itor</b>`.
/// Leaving one such element and entering the next separates them. Each step up costs one visit of `budget`.
fn same_word(before: &NodeRef, after: &NodeRef, budget: &mut usize) -> bool {
    let mut reaches = |from: &NodeRef, to: &NodeRef, sibling: fn(&NodeRef) -> Option<NodeId>| {
        let mut node = *from;
        while spend(budget) {
            if let Some(next) = sibling(&node) {
                return next == to.id;
            }
            match node.parent() {
                Some(p) if p.node_name().is_some_and(|n| IN_WORD.contains(&&*n)) => node = p,
                _ => return false,
            }
        }
        false
    };
    reaches(after, before, |n| n.prev_sibling().map(|s| s.id))
        || reaches(before, after, |n| n.next_sibling().map(|s| s.id))
}

/// The text under `node`, whitespace-collapsed to one line and cut at `SCORE_CAP` characters while it is collected,
/// so a deeply nested hostile page costs bounded memory and time; true when it stopped before the node's end. The walk
/// stops when `budget` is spent: a node costs one visit and a text node 1 more per 8 bytes, as scanning its whitespace
/// costs time without yielding text.
fn text_of(node: &NodeRef, budget: &mut usize) -> (String, bool) {
    let mut out = String::new();
    let mut len = 0;
    // the last text node that held a word, and whether it ended in whitespace
    let mut last: Option<(NodeRef, bool)> = None;
    for t in node.descendants_it() {
        if !spend(budget) {
            return (out, true);
        }
        let stop = t.query(|n| match &n.data {
            NodeData::Text { contents } => {
                let text: &str = contents;
                if !spend_n(budget, text.len() / 8) {
                    return true;
                }
                let glue = !text.starts_with(char::is_whitespace)
                    && last
                        .is_some_and(|(before, spaced)| !spaced && same_word(&before, &t, budget));
                let held = len;
                let full = push_words(text, glue, &mut out, &mut len);
                if len > held {
                    last = Some((t, text.ends_with(char::is_whitespace)));
                }
                full
            }
            _ => false,
        });
        if stop == Some(true) {
            return (out, true);
        }
    }
    (out, false)
}

/// Every set of at least `MIN_ITEMS` like children of one parent outside `nav`, `header` and `footer`: each child goes
/// with its most common class among its siblings of the same element, of equally common ones the alphabetically first.
/// A child without a class goes with its element's most common class, or with the others when none of that element has
/// one.
fn candidates<'a>(doc: &'a Document, link: &Matcher, budget: &mut usize) -> Vec<Candidate<'a>> {
    let skipped = Matcher::new("nav, header, footer").expect("static selector");
    // the nodes in or under a skipped one; the walk is in document order, so a parent is known before its children
    let mut inside = HashSet::new();
    let mut found = Vec::new();
    for parent in doc.select("*").nodes() {
        if parent.is_match(&skipped) || parent.parent().is_some_and(|p| inside.contains(&p.id)) {
            inside.insert(parent.id);
            continue;
        }
        let mut names: Vec<(String, BTreeSet<String>)> = Vec::new();
        let mut children = Vec::new();
        for child in parent.element_children() {
            let (text, stopped_early) = text_of(&child, budget);
            if text.chars().count() >= MIN_TEXT {
                let tag = child.node_name().unwrap_or_default().to_uppercase();
                let class = child.class().unwrap_or_default();
                let classes = class.split_whitespace().map(str::to_owned).collect();
                names.push((tag, classes));
                children.push((child, text, stopped_early));
            }
        }
        let mut counts: HashMap<(&str, &str), usize> = HashMap::new();
        for (tag, classes) in &names {
            for class in classes {
                *counts.entry((tag, class)).or_default() += 1;
            }
        }
        // each element's most common class
        let mut top: HashMap<&str, (usize, Reverse<&str>)> = HashMap::new();
        for (&(tag, class), &count) in &counts {
            let best = top.entry(tag).or_insert((count, Reverse(class)));
            *best = (*best).max((count, Reverse(class)));
        }
        let mut by_kind: BTreeMap<(&str, Option<&str>), Vec<_>> = BTreeMap::new();
        for ((tag, classes), child) in names.iter().zip(children) {
            let class = classes
                .iter()
                .map(String::as_str)
                .max_by_key(|&class| (counts[&(tag.as_str(), class)], Reverse(class)))
                .or_else(|| top.get(tag.as_str()).map(|(_, class)| class.0));
            by_kind.entry((tag, class)).or_default().push(child);
        }
        for ((tag, class), items) in by_kind
            .into_iter()
            .filter(|(_, items)| items.len() >= MIN_ITEMS)
        {
            // the items' text, each already cut at the cap
            let volume: usize = items.iter().map(|(_, t, _)| t.chars().count()).sum();
            let linked = items
                .iter()
                .filter(|(n, ..)| has_link(n, link, budget))
                .count();
            // times the square of the share of items with a link
            let score = volume * linked * linked / (items.len() * items.len());
            found.push(Candidate {
                // the shared class, not the first item's: an agent copies it into `item`
                kind: class.map_or_else(|| tag.to_owned(), |class| format!("{tag}.{class}")),
                parent: *parent,
                items,
                score,
                volume,
            });
        }
    }
    found
}

/// Drops each group that sits inside the items of a group with an equal or higher score. Without links both score 0,
/// and the outer group goes instead when more than half its items each hold a longer group. Cells don't count as such
/// a group, and table rows never go this way: a row's cells are its fields.
// shortcut: its walks cost groups times depth, not charged to `VISITS`; charge them when a deep page makes `rows` slow
fn drop_wrapped(found: &mut Vec<Candidate>) {
    let is = |c: &Candidate, tags: &[&str]| tags.iter().any(|tag| c.items[0].0.has_name(tag));
    // the size of the group that each item without links is in; an item is in one group only
    let mut sizes: HashMap<NodeId, usize> = HashMap::new();
    for c in found.iter().filter(|c| c.score == 0 && !is(c, &["tr"])) {
        sizes.extend(c.items.iter().map(|(item, ..)| (item.id, c.items.len())));
    }
    let mut holds_longer: HashSet<NodeId> = HashSet::new();
    for c in found
        .iter()
        .filter(|c| c.score == 0 && !is(c, &["td", "th"]))
    {
        holds_longer.extend(
            std::iter::once(c.parent)
                .chain(c.parent.ancestors_it(None))
                .map(|n| n.id)
                .filter(|id| sizes.get(id).is_some_and(|&size| c.items.len() > size)),
        );
    }
    let goes = |c: &Candidate| {
        let holding = c
            .items
            .iter()
            .filter(|(item, ..)| holds_longer.contains(&item.id))
            .count();
        holding * 2 > c.items.len()
    };
    found.retain(|c| !goes(c));
    let mut best: HashMap<NodeId, usize> = HashMap::new();
    for c in found.iter() {
        best.extend(c.items.iter().map(|(item, ..)| (item.id, c.score)));
    }
    found.retain(|c| {
        !std::iter::once(c.parent)
            .chain(c.parent.ancestors_it(None))
            .any(|n| best.get(&n.id).is_some_and(|&s| s >= c.score))
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    const ADS: &str = include_str!("../tests/fixtures/rows/ads_page.html");
    const CARDS: &str = include_str!("../tests/fixtures/rows/product_cards_page.html");
    const TILES: &str = include_str!("../tests/fixtures/rows/tiles_page.html");

    fn base() -> Url {
        Url::parse("https://shop.example/list/").unwrap()
    }

    fn groups(html: &str) -> Vec<Group> {
        find_groups(html, &base(), None).unwrap()
    }

    fn count(html: &str, selector: &str) -> usize {
        Document::from(html).select(selector).length()
    }

    /// `n` list items of distinct, long enough text.
    fn items(tag: &str, class: &str, n: usize) -> String {
        many(n, |i| {
            format!("<{tag} class=\"{class}\">item number {i} with enough text</{tag}>")
        })
    }

    fn many(n: usize, item: impl Fn(usize) -> String) -> String {
        (0..n).fold(String::new(), |mut all, i| {
            all.push_str(&item(i));
            all
        })
    }

    #[test]
    fn ads_page_first_group_is_the_ads() {
        let found = groups(ADS);
        assert_eq!(
            found[0].rows.len(),
            count(ADS, "ul#srchrslt-adtable > li[data-clickable=card]")
        );
        assert_ne!(found[0].rows[0].text, "");
    }

    #[test]
    fn product_cards_page_first_group_is_the_products() {
        let found = groups(CARDS);
        assert_eq!(
            found[0].rows.len(),
            count(CARDS, "div.card.galleryview__item")
        );
    }

    #[test]
    fn product_cards_page_item_selector_reads_the_filters() {
        let found = find_groups(CARDS, &base(), Some("div.filter-element")).unwrap();
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].rows.len(), count(CARDS, "div.filter-element"));
    }

    #[test]
    fn tiles_page_first_group_is_the_tiles() {
        let found = groups(TILES);
        assert_eq!(found[0].rows.len(), count(TILES, "h3 + div > article"));
        assert_ne!(found[0].rows[0].text, "");
    }

    #[test]
    fn nav_header_and_footer_are_skipped() {
        for tag in ["nav", "header", "footer"] {
            let html = format!(
                "<{tag}><div>{}</div></{tag}><main><ul>{}</ul></main>",
                items("a", "l", 10).replace("<a ", "<a href=\"/x\" "),
                items("li", "", 6)
            );
            let found = groups(&html);
            assert_eq!(found.len(), 1, "{tag}");
            assert!(found[0].kind.starts_with("LI"), "{tag}");
        }
    }

    /// `n` `li`s, each a link with text of the given length plus `inner` HTML after it.
    fn linked(n: usize, text_len: usize, inner: &str) -> String {
        many(n, |i| {
            format!(
                "<li><a href=\"/p/{i}\">{}</a>{inner}</li>",
                "w".repeat(text_len)
            )
        })
    }

    #[test]
    fn inner_group_with_a_lower_score_is_dropped() {
        // each outer item holds its own long text and a shorter inner list, so its group scores higher
        let inner = format!("<ul>{}</ul>", linked(6, 20, ""));
        let found = groups(&format!("<ul>{}</ul>", linked(6, 60, &inner)));
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].rows.len(), 6);
    }

    #[test]
    fn inner_group_that_outscores_its_wrapper_survives() {
        // one outer item holds a list of ten long linked items; the outer group's text is cut at the cap
        let big = format!("<ul>{}</ul>", linked(10, 400, ""));
        let first = format!("<li><a href=\"/o/0\">{}</a>{big}</li>", "w".repeat(20));
        let found = groups(&format!("<ul>{first}{}</ul>", linked(5, 20, "")));
        let sizes: Vec<usize> = found.iter().map(|g| g.rows.len()).collect();
        assert_eq!(sizes, [10, 6]);
    }

    #[test]
    fn a_javascript_or_mailto_link_is_not_the_row_link() {
        let item = "<li><a href=\"javascript:void(0)\">fav</a><a href=\"mailto:a@shop.example\">mail</a><a href=\"/p/1\">Title of the product</a></li>";
        let found = groups(&format!("<ul>{}</ul>", item.repeat(6)));
        assert_eq!(
            found[0].rows[0].link.as_ref().unwrap().as_str(),
            "https://shop.example/p/1"
        );
    }

    #[test]
    fn an_item_that_is_a_link_has_its_own_link() {
        let found = groups(&format!(
            "<div>{}</div>",
            many(6, |i| format!(
                "<a href=\"/p/{i}\">product number {i} with text</a>"
            ))
        ));
        assert_eq!(
            found[0].rows[0].link.as_ref().unwrap().as_str(),
            "https://shop.example/p/0"
        );
    }

    #[test]
    fn a_hash_link_is_not_the_row_link() {
        let item = "<li><a href=\"#\">fav</a><a href=\"\">none</a><a href=\"/p/1\">Title of the product</a></li>";
        let found = groups(&format!("<ul>{}</ul>", item.repeat(6)));
        assert_eq!(
            found[0].rows[0].link.as_ref().unwrap().as_str(),
            "https://shop.example/p/1"
        );
    }

    #[test]
    fn without_links_the_larger_group_comes_first() {
        let cards = many(200, |i| {
            format!("<div class=\"card\" onclick=\"go()\">card number {i} with long text</div>")
        });
        let found = groups(&format!(
            "<ul>{}</ul><section>{cards}</section>",
            items("li", "", 6)
        ));
        assert_eq!(found[0].rows.len(), 200);
    }

    #[test]
    fn link_share_is_squared() {
        // scores: half-linked 600 * 1/4 = 150, fully linked 240; a plain share would give 300 and the other order
        let half = many(6, |i| {
            let text = "x".repeat(100);
            if i < 3 {
                format!("<p><a href=\"/a\">{text}</a></p>")
            } else {
                format!("<p>{text}</p>")
            }
        });
        let full = many(6, |i| {
            format!("<li><a href=\"/b/{i}\">{}</a></li>", "y".repeat(40))
        });
        let found = groups(&format!("<div>{half}</div><ul>{full}</ul>"));
        assert_eq!(found[0].kind, "LI");
    }

    #[test]
    fn hidden_and_script_text_is_not_counted() {
        let long = "x".repeat(40);
        let html = format!(
            "<ul>{}{}{}</ul>",
            format!("<li>a<script>{long}</script></li>").repeat(2),
            format!("<li>b<template>{long}</template></li>").repeat(2),
            format!("<li>c<span aria-hidden=\"true\">{long}</span></li>").repeat(2),
        );
        assert!(groups(&html).is_empty());
    }

    #[test]
    fn fewer_than_six_is_no_group() {
        assert!(groups(&format!("<ul>{}</ul>", items("li", "", 5))).is_empty());
    }

    #[test]
    fn item_selector_overrides() {
        let html = format!(
            "<ul>{}{}</ul>",
            items("li", "pick", 3),
            items("li", "other", 8)
        );
        let found = find_groups(&html, &base(), Some("li.pick")).unwrap();
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].rows.len(), 3);
    }

    #[test]
    fn invalid_item_selector_is_an_error() {
        assert!(find_groups("<ul></ul>", &base(), Some("li[")).is_err());
    }

    #[test]
    fn row_text_is_one_line_and_cut() {
        let long = "word\n".repeat(80);
        let html = format!("<ul>{}</ul>", format!("<li>{long}</li>").repeat(6));
        let text = &groups(&html)[0].rows[0].text;
        assert!(!text.contains('\n'));
        assert!(text.chars().count() <= 200);
    }

    /// The first row's text of six `li`s that each hold `inside`.
    fn row_text(inside: &str) -> String {
        groups(&format!(
            "<ul>{}</ul>",
            format!("<li>{inside}</li>").repeat(6)
        ))[0]
            .rows[0]
            .text
            .clone()
    }

    #[test]
    fn a_long_row_keeps_its_start_and_its_end() {
        let text = row_text(&format!("Monitor X {} ab € 479,00", "spec ".repeat(50)));
        assert!(text.starts_with("Monitor X spec"), "{text}");
        assert!(text.contains(" … "), "{text}");
        assert!(text.ends_with("ab € 479,00"), "{text}");
        assert!(text.chars().count() <= 200, "{text}");
    }

    #[test]
    fn a_row_whose_end_was_not_read_says_so() {
        let text = row_text(&format!("Monitor X {} ab € 479,00", "spec ".repeat(100)));
        assert!(text.ends_with(" …"), "{text}");
        assert!(text.chars().count() <= 200, "{text}");
    }

    #[test]
    fn one_long_word_is_still_cut() {
        assert!(row_text(&"w".repeat(390)).chars().count() <= 200);
    }

    #[test]
    fn a_long_row_is_cut_between_words() {
        let text = row_text(&format!("{}price", "abcdefg ".repeat(40)));
        assert!(text.contains(" … "), "{text}");
        assert!(
            text.split(' ')
                .all(|word| ["abcdefg", "…", "price"].contains(&word)),
            "{text}"
        );
    }

    #[test]
    fn a_long_word_at_the_first_cut_is_cut_inside() {
        let text = row_text(&format!("Monitor {} ab € 479,00", "w".repeat(200)));
        let start = format!("Monitor {} … w", "w".repeat(122));
        assert!(text.starts_with(&start), "{text}");
        assert!(text.ends_with("w ab € 479,00"), "{text}");
        assert!(text.chars().count() <= 200, "{text}");
    }

    #[test]
    fn a_long_word_at_the_second_cut_is_cut_inside() {
        let text = row_text(&format!("{}{} 479", "spec ".repeat(40), "w".repeat(100)));
        let end = format!("spec … {} 479", "w".repeat(63));
        assert!(text.ends_with(&end), "{text}");
        assert!(text.chars().count() <= 200, "{text}");
    }

    #[test]
    fn a_text_without_spaces_that_was_not_read_to_its_end_keeps_its_start() {
        let text = row_text(&format!("新品 {}", "字".repeat(500)));
        assert_eq!(text, format!("新品 {} …", "字".repeat(195)));
    }

    #[test]
    fn an_item_of_400_characters_was_read_to_its_end() {
        let text = row_text(&format!("xx{}end", "word ".repeat(79)));
        assert!(text.ends_with("end"), "{text}");
    }

    #[test]
    fn a_row_of_200_characters_is_not_cut() {
        let text = format!("{}end", "word ".repeat(39)) + "xx";
        assert_eq!(text.chars().count(), 200);
        assert_eq!(row_text(&text), text);
    }

    #[test]
    fn formatting_does_not_split_a_word() {
        for (html, text) in [
            ("Mon<b>itor</b> with a stand", "Monitor with a stand"),
            (
                "<strong>Mon</strong>itor with a stand",
                "Monitor with a stand",
            ),
            ("Mon<b><i>itor</i></b> with a stand", "Monitor with a stand"),
            (
                "price of 1<em>299</em> euros now",
                "price of 1299 euros now",
            ),
        ] {
            assert_eq!(row_text(html), text, "{html}");
        }
    }

    #[test]
    fn separate_fields_keep_their_space() {
        for (html, text) in [
            (
                "<span>Title of it</span><span>12,99</span>",
                "Title of it 12,99",
            ),
            (
                "Title of it <s>899,99</s>799,99",
                "Title of it 899,99 799,99",
            ),
            (
                "Title of the item 12<sup>99</sup>",
                "Title of the item 12 99",
            ),
            (
                "<b>Title of the item</b><b>12,99</b>",
                "Title of the item 12,99",
            ),
            (
                "Title of the item 12<script></script>99",
                "Title of the item 12 99",
            ),
            ("Title of <b>the item</b> 12,99", "Title of the item 12,99"),
        ] {
            assert_eq!(row_text(html), text, "{html}");
        }
    }

    #[test]
    fn a_hidden_element_before_a_bold_price_keeps_a_space() {
        let html = "Title of it 4,5<span aria-hidden=\"true\">★</span><b>479 €</b>";
        assert_eq!(row_text(html), "Title of it 4,5 479 €");
    }

    #[test]
    fn a_word_with_a_hidden_element_inside_is_split() {
        let html = "Mon<i hidden>x</i><b>itor</b> with a stand";
        assert_eq!(row_text(html), "Mon itor with a stand");
    }

    #[test]
    fn text_says_when_the_budget_ended_it() {
        let doc = Document::from("<p>one <i>two</i> <i>three</i></p>");
        assert!(text_of(&doc.select("p").nodes()[0], &mut 3).1);
        assert!(!text_of(&doc.select("p").nodes()[0], &mut 1000).1);
    }

    #[test]
    fn a_short_text_that_was_not_read_to_its_end_says_so() {
        assert_eq!(shorten("one two", true), "one …");
        assert_eq!(shorten("one … two", true), "one …");
    }

    #[test]
    fn one_word_that_stopped_early_gets_one_mark() {
        let text = row_text(&"w".repeat(500));
        assert_eq!(text.matches('…').count(), 1, "{text}");
        assert!(text.ends_with('…') && text.chars().count() <= 200, "{text}");
    }

    #[test]
    fn link_is_absolute_against_the_base() {
        let linked = "<li><a href=\"item/1\">item with a link and text</a></li>".repeat(5);
        let html = format!("<ul>{linked}<li>item without any link at all</li></ul>");
        let rows = &groups(&html)[0].rows;
        assert_eq!(
            rows[0].link.as_ref().unwrap().as_str(),
            "https://shop.example/list/item/1"
        );
        assert!(rows[5].link.is_none());
    }

    fn rows(n: usize, len: usize) -> Group {
        Group {
            kind: "LI".into(),
            rows: (0..n)
                .map(|i| Row {
                    text: format!("row{i} ").repeat(len / 5).trim().into(),
                    link: None,
                })
                .collect(),
        }
    }

    #[test]
    fn render_limit_and_pick() {
        let all = [rows(10, 20), rows(7, 20)];
        let both = render(&all, None, 3, 10_000);
        assert_eq!(
            both.lines()
                .filter(|l| l.starts_with("1. ") || l.starts_with("3. "))
                .count(),
            4
        );
        assert!(both.contains("Showing 3 of 10."));
        let second = render(&all, Some(2), 3, 10_000);
        assert!(second.starts_with("Group 2: 7 items (LI)\n"));
        assert!(!second.contains("Group 1"));
    }

    #[test]
    fn render_budget_stops_on_a_whole_row() {
        let group = rows(50, 150);
        let out = render(std::slice::from_ref(&group), None, 200, 1000);
        let printed = out.lines().filter(|l| l.contains(". row")).count();
        assert!(printed > 0 && printed < 50);
        for (i, line) in out.lines().filter(|l| l.contains(". row")).enumerate() {
            assert_eq!(line, format!("{}. {}", i + 1, group.rows[i].text));
        }
        assert!(out.contains(&format!("Showing {printed} of 50.")));
    }

    #[test]
    fn render_prints_the_link_after_the_text() {
        let group = Group {
            kind: "LI".into(),
            rows: vec![Row {
                text: "Title".into(),
                link: Some(Url::parse("https://shop.example/p/1").unwrap()),
            }],
        };
        let out = render(&[group], None, 5, 1000);
        assert!(out.contains("1. Title | https://shop.example/p/1\n"));
    }

    /// The text of a `<p>` holding `inside`.
    fn capped(inside: &str) -> String {
        let doc = Document::from(format!("<p>{inside}</p>").as_str());
        text_of(&doc.select("p").nodes()[0], &mut 1000).0
    }

    #[test]
    fn text_stops_at_the_cap_after_a_word_that_ends_on_it() {
        let word = "w".repeat(SCORE_CAP);
        assert_eq!(capped(&format!("{word} more words")), word);
    }

    #[test]
    fn text_cuts_one_long_word_at_the_cap() {
        let text = capped(&"w".repeat(SCORE_CAP + 100));
        assert_eq!(text.chars().count(), SCORE_CAP);
    }

    #[test]
    fn text_keeps_a_separator_and_word_that_reach_the_cap_exactly() {
        let text = capped(&format!("{} b more", "w".repeat(SCORE_CAP - 2)));
        assert_eq!(text.chars().count(), SCORE_CAP);
        assert!(text.ends_with(" b"), "{text}");
    }

    #[test]
    fn text_drops_a_separator_with_no_room_for_a_character() {
        let word = "w".repeat(SCORE_CAP - 1);
        assert_eq!(capped(&format!("{word} more")), word);
    }

    #[test]
    fn render_cuts_a_hostile_kind() {
        let mut group = rows(1, 20);
        group.kind = "x".repeat(10_000);
        let out = render(&[group], None, 5, 1000);
        let head = out.lines().next().unwrap();
        assert_eq!(head, format!("Group 1: 1 items ({})", "x".repeat(80)));
    }

    #[test]
    fn render_skips_a_group_the_budget_has_no_room_for() {
        let first = rows(2, 150);
        let out = render(&[first, rows(2, 150)], None, 5, 400);
        assert!(!out.contains("Group 2"));
    }

    #[test]
    fn items_with_an_extra_class_stay_in_the_list() {
        let html = format!(
            "<ul>{}{}{}</ul>",
            items("li", "ad", 5),
            items("li", "a-top ad z", 4),
            items("li", "ad", 5)
        );
        let found = groups(&html);
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].rows.len(), 14);
        assert!(found[0].rows[4].text.contains("number 4"));
        assert!(found[0].rows[5].text.contains("number 0"));
        assert!(found[0].rows[9].text.contains("number 0"));
        assert_eq!(found[0].kind, "LI.ad");
    }

    #[test]
    fn the_label_names_the_class_the_items_share() {
        let html = format!(
            "<ul>{}{}</ul>",
            items("li", "ad top", 4),
            items("li", "ad", 10)
        );
        let found = groups(&html);
        assert_eq!((found[0].rows.len(), found[0].kind.as_str()), (14, "LI.ad"));
    }

    #[test]
    fn items_without_a_class_belong_to_their_neighbours() {
        let html = format!("<ul>{}{}</ul>", items("li", "", 8), items("li", "top", 3));
        assert_eq!(groups(&html)[0].rows.len(), 11);
    }

    #[test]
    fn an_id_like_class_per_item_does_not_split_the_list() {
        let cards = many(8, |i| {
            format!("<div class=\"a{i} card\">card number {i} with text</div>")
        });
        let found = groups(&format!("<section>{cards}</section>"));
        assert_eq!(
            (found[0].rows.len(), found[0].kind.as_str()),
            (8, "DIV.card")
        );
    }

    #[test]
    fn neighbours_without_a_common_class_stay_apart() {
        let html = format!(
            "<div>{}{}</div>",
            items("p", "one", 7),
            items("p", "two", 6)
        );
        let sizes: Vec<usize> = groups(&html).iter().map(|g| g.rows.len()).collect();
        assert_eq!(sizes, [7, 6]);
    }

    #[test]
    fn a_tie_of_classes_does_not_depend_on_their_order() {
        let list = |a: &str, b: &str, c: &str| {
            let html = [a, b, c].map(|class| items("li", class, 4)).concat();
            groups(&format!("<ul>{html}</ul>"))[0].rows.len()
        };
        assert_eq!(list("a b", "b c", "c a"), 8);
        assert_eq!(list("b a", "c b", "a c"), 8);
    }

    #[test]
    fn ten_thousand_classes_take_no_time() {
        let cards = many(10_000, |i| {
            format!("<p class=\"c{i}\">text number {i} that counts</p>")
        });
        let started = std::time::Instant::now();
        groups(&format!("<div>{cards}</div>"));
        assert!(started.elapsed() < std::time::Duration::from_secs(5));
    }

    #[test]
    fn without_links_the_items_win_over_their_sections() {
        let html = many(6, |_| {
            format!("<section>{}</section>", items("div", "card", 50))
        });
        let sizes: Vec<usize> = groups(&format!("<main>{html}</main>"))
            .iter()
            .map(|g| g.rows.len())
            .collect();
        assert_eq!(sizes, [50, 50]);
    }

    #[test]
    fn without_links_cards_win_over_the_lines_inside_them() {
        let html = many(30, |_| {
            format!("<div class=\"card\"><ul>{}</ul></div>", items("li", "", 6))
        });
        assert_eq!(groups(&format!("<main>{html}</main>"))[0].rows.len(), 30);
    }

    #[test]
    fn without_links_one_long_list_in_a_card_does_not_replace_the_cards() {
        let html = many(30, |i| {
            let lines = if i == 3 {
                items("li", "", 31)
            } else {
                String::new()
            };
            format!("<div class=\"card\">card number {i} with enough text<ul>{lines}</ul></div>")
        });
        assert_eq!(groups(&format!("<main>{html}</main>"))[0].rows.len(), 30);
    }

    #[test]
    fn without_links_table_rows_win_over_their_cells() {
        let html = many(8, |_| format!("<tr>{}</tr>", items("td", "", 10)));
        let found = groups(&format!("<table>{html}</table>"));
        assert_eq!((found[0].rows.len(), found[0].kind.as_str()), (8, "TR"));
    }

    #[test]
    fn without_links_table_rows_stay_when_their_cells_hold_longer_lists() {
        let list = format!("<td><ul>{}</ul></td>", items("li", "", 9));
        let html = many(8, |_| format!("<tr>{}{list}</tr>", items("td", "", 9)));
        let found = groups(&format!("<table>{html}</table>"));
        assert_eq!((found[0].rows.len(), found[0].kind.as_str()), (8, "TR"));
    }

    /// The sizes of the groups on a page that holds `inside`.
    fn sizes(inside: &str) -> Vec<usize> {
        groups(&format!("<main>{inside}</main>"))
            .iter()
            .map(|g| g.rows.len())
            .collect()
    }

    #[test]
    fn linked_cards_stay_when_each_holds_more_plain_lines() {
        // D9's numbers (6 cards of 8 lines), which without links give the lines; a link per card gives the cards
        let lines = format!("<ul>{}</ul>", items("li", "", 8));
        assert_eq!(sizes(&format!("<ul>{}</ul>", linked(6, 20, &lines))), [6]);
    }

    #[test]
    fn without_links_half_the_sections_are_not_most() {
        let html = many(6, |i| {
            format!(
                "<section>{}</section>",
                items("div", "card", if i < 3 { 50 } else { 5 })
            )
        });
        assert_eq!(sizes(&html), [6]);
    }

    #[test]
    fn without_links_a_list_as_long_as_the_sections_is_not_longer() {
        let html = many(6, |_| {
            format!("<section>{}</section>", items("div", "card", 6))
        });
        assert_eq!(sizes(&html), [6]);
    }

    #[test]
    fn without_links_cells_do_not_replace_the_sections_around_their_table() {
        let html = many(6, |_| {
            format!(
                "<section><table><tr>{}</tr></table></section>",
                items("td", "", 10)
            )
        });
        assert_eq!(sizes(&html), [6]);
    }

    #[test]
    fn without_links_sections_go_for_lists_that_are_dropped_themselves() {
        let html = many(8, |_| {
            let cards = many(7, |i| {
                let lines = if i < 3 {
                    items("li", "", 10)
                } else {
                    String::new()
                };
                format!(
                    "<div class=\"card\">card number {i} with enough text<ul>{lines}</ul></div>"
                )
            });
            format!("<section>{cards}</section>")
        });
        assert_eq!(sizes(&html), [7, 7]);
    }
}
