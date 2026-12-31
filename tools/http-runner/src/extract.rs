//! Reads one value out of a JSON or XML reply, for `{{name.response.body.<path>}}`.

use jsonpath_rust::JsonPath;
use jsonpath_rust::parser::model::{Segment, Selector};
use jsonpath_rust::parser::parse_json_path;
use quick_xml::Reader;
use quick_xml::events::Event;
use serde_json::Value as Json;
use sxd_document::dom::Document;
use sxd_xpath::Value as Xml;
use sxd_xpath::nodeset::Node;

use crate::mask::maskable;

/// Masking time grows with the number of values, so one reply may add only this many.
const MAX_VALUES: usize = 256;
const MAX_VALUE_BYTES: usize = 64 * 1024;

/// Evaluating a path over deeper XML can exhaust the stack.
const MAX_DEPTH: usize = 256;

/// Reading a path recurses with its brackets and its operators, so both are limited.
const MAX_PATH_CHARS: usize = 1000;
const MAX_PATH_DEPTH: usize = 32;

/// What a reply may pad a value with. Not a no-break space, in which a misread `à` ends.
pub(crate) const PADDING: [char; 4] = [' ', '\t', '\r', '\n'];

/// What may precede a `(` in a reference: node tests, the two name functions, and operators.
const SELECTING: [&str; 10] = [
    "local-name",
    "name",
    "text",
    "node",
    "comment",
    "processing-instruction",
    "and",
    "or",
    "div",
    "mod",
];

/// A path starting with `$` is `JSONPath`; any other is `XPath` 1.0 with no namespace map. A path
/// selects and never computes, so a `JSONPath` filter, any `XPath` function but `local-name` and
/// `name`, an `XPath` whose result is not a node-set, and one that reads the document root or an
/// element with element children are refused. The first match wins: a JSON string yields its
/// content, a number the text the reply wrote, any other JSON value its JSON text; an `XPath` node
/// its text content (an attribute its value).
///
/// # Errors
///
/// Returns why the body or the path cannot be used, or that the path matches nothing.
pub fn from_body(body: &str, path: &str) -> Result<String, String> {
    if path.starts_with('$') {
        from_json(body, path)
    } else {
        from_xml(body, path)
    }
}

fn from_json(body: &str, path: &str) -> Result<String, String> {
    if parse_json_path(path).is_ok_and(|query| query.segments.iter().any(has_filter)) {
        return Err(format!(
            "JSONPath `{path}` has a `?` filter, but a reference selects a value and never computes one; \
             use the plain path, as in $.items[0].id"
        ));
    }
    let json: Json =
        serde_json::from_str(body).map_err(|e| format!("the reply is not valid JSON: {e}"))?;
    let found = json
        .query(path)
        .map_err(|e| format!("cannot use JSONPath `{path}`: {e}"))?;
    match found.first() {
        None => Err(format!("JSONPath `{path}` matches nothing in the reply")),
        Some(Json::String(s)) => Ok(s.clone()),
        // Parsing rounds a number, so its text comes from the quoted copy, where it is a string.
        Some(Json::Number(_)) => {
            // Freed first: a large reply parsed twice at once takes gigabytes.
            drop(found);
            drop(json);
            from_json(&quote_numbers(body), path)
        }
        Some(other) => Ok(other.to_string()),
    }
}

/// `body` with quotes around every number outside a string, so that parsing keeps its digits.
fn quote_numbers(body: &str) -> String {
    let mut quoted = String::with_capacity(body.len());
    let (mut in_string, mut escaped, mut in_number) = (false, false, false);
    for c in body.chars() {
        if in_number && !matches!(c, '0'..='9' | '+' | '-' | '.' | 'e' | 'E') {
            quoted.push('"');
            in_number = false;
        }
        if in_string {
            in_string = escaped || c != '"';
            escaped = !escaped && c == '\\';
        } else if c == '"' {
            in_string = true;
        } else if !in_number && matches!(c, '0'..='9' | '-') {
            quoted.push('"');
            in_number = true;
        }
        quoted.push(c);
    }
    if in_number {
        quoted.push('"');
    }
    quoted
}

fn from_xml(body: &str, path: &str) -> Result<String, String> {
    if let Some(reason) = over_path_limit(path) {
        return Err(reason);
    }
    if has_prefix(path) {
        return Err(format!(
            "XPath `{path}` uses a namespace prefix, which has no namespace here; \
             match by local name instead, as in //*[local-name()='name']"
        ));
    }
    if let Some(call) = computing_call(path) {
        return Err(format!(
            "XPath `{path}` calls `{call}()`, but a reference selects a value and never computes one; \
             use the plain path, where only local-name() and name() are allowed"
        ));
    }
    let deep = || {
        format!(
            "the reply is nested deeper than {MAX_DEPTH} levels, so a reference cannot be read from it"
        )
    };
    match nesting(body) {
        Nesting::Fine => {}
        Nesting::TooDeep => return Err(deep()),
        Nesting::DeepButBroken => return Err("the reply is not valid XML".into()),
    }
    let package = sxd_document::parser::parse(body)
        .map_err(|e| format!("the reply is not valid XML: {e}"))?;
    let document = package.as_document();
    if too_deep(document) {
        return Err(deep());
    }
    match sxd_xpath::evaluate_xpath(&document, path) {
        Err(e) => Err(format!("cannot use XPath `{path}`: {e}")),
        // The node `Value::string` reads, so what is checked is what is returned.
        Ok(Xml::Nodeset(nodes)) => match nodes.document_order_first() {
            None => Err(format!("XPath `{path}` matches nothing in the reply")),
            Some(node) if joins_text(node) => Err(format!(
                "XPath `{path}` reads a parent element or the whole document, but a reference selects a value and never computes one; \
                 name a leaf element, a text node or an attribute"
            )),
            Some(node) => Ok(node.string_value()),
        },
        Ok(_) => Err(format!(
            "XPath `{path}` yields a computed result, but a reference selects a value and never computes one; \
             use the plain path to the element or attribute"
        )),
    }
}

/// Whether the text of `node` is its descendants' text joined, which no mask would match.
fn joins_text(node: Node) -> bool {
    match node {
        Node::Root(_) => true,
        Node::Element(element) => element.children().iter().any(|c| c.element().is_some()),
        _ => false,
    }
}

fn has_filter(segment: &Segment) -> bool {
    match segment {
        Segment::Descendant(inner) => has_filter(inner),
        Segment::Selector(selector) => matches!(selector, Selector::Filter(_)),
        Segment::Selectors(selectors) => selectors.iter().any(|s| matches!(s, Selector::Filter(_))),
    }
}

/// The first name before a `(` outside quotes that is a function other than those in `SELECTING`.
fn computing_call(path: &str) -> Option<&str> {
    let starts_name = |c: char| c.is_alphabetic() || c == '_';
    let mut quote = None;
    for (i, c) in path.char_indices() {
        match quote {
            Some(q) if c == q => quote = None,
            None if c == '"' || c == '\'' => quote = Some(c),
            None if c == '(' => {
                let name = path[..i]
                    .trim_end()
                    .rsplit(|c: char| !(c.is_alphanumeric() || matches!(c, '-' | '_' | '.')))
                    .next()
                    .unwrap_or_default()
                    // In `1-substring(` the `-` is an operator, not part of the name.
                    .trim_start_matches(|c| !starts_name(c));
                if !name.is_empty() && !SELECTING.contains(&name) {
                    return Some(name);
                }
            }
            _ => {}
        }
    }
    None
}

/// Why `path` is too long or too deeply nested to be read; the text never repeats the path.
fn over_path_limit(path: &str) -> Option<String> {
    let chars = path.chars().count();
    if chars > MAX_PATH_CHARS {
        return Some(format!(
            "the XPath is {chars} characters long, but a reference may have at most {MAX_PATH_CHARS} characters"
        ));
    }
    let mut quote = None;
    let mut depth = 0_usize;
    for c in path.chars() {
        match quote {
            Some(q) if c == q => quote = None,
            None if c == '"' || c == '\'' => quote = Some(c),
            None if c == '(' || c == '[' => {
                depth += 1;
                if depth > MAX_PATH_DEPTH {
                    return Some(format!(
                        "the XPath nests brackets deeper than {MAX_PATH_DEPTH} levels"
                    ));
                }
            }
            None if c == ')' || c == ']' => depth = depth.saturating_sub(1),
            _ => {}
        }
    }
    None
}

enum Nesting {
    Fine,
    TooDeep,
    /// Past the limit, but not XML: an element stays open or a tag cannot be read.
    DeepButBroken,
}

/// How deep `body` nests its elements, read before sxd parses it: sxd takes seconds for a deep text.
/// Where the two disagree, quick-xml accepts more, so a deep reply is withheld rather than shown.
fn nesting(body: &str) -> Nesting {
    let mut reader = Reader::from_str(after_prolog(body));
    let mut depth = 0_usize;
    let mut deep = false;
    let closed = loop {
        match reader.read_event() {
            Ok(Event::Start(_)) => {
                depth += 1;
                deep |= depth > MAX_DEPTH;
            }
            Ok(Event::Empty(_)) => deep |= depth >= MAX_DEPTH,
            // The reader refuses an end without a start, so this never goes below zero.
            Ok(Event::End(_)) => depth -= 1,
            Ok(Event::Eof) => break depth == 0,
            Ok(_) => {}
            Err(_) => break false,
        }
    };
    match (deep, closed) {
        (false, _) => Nesting::Fine,
        (true, true) => Nesting::TooDeep,
        (true, false) => Nesting::DeepButBroken,
    }
}

/// `body` from its first element on, skipping what precedes it the way sxd reads it: quick-xml ends
/// a DOCTYPE at another place. Empty when a part of it never ends, which sxd refuses too.
fn after_prolog(body: &str) -> &str {
    let mut rest = body;
    loop {
        rest = rest.trim_start_matches([' ', '\t', '\r', '\n']);
        let after = if let Some(comment) = rest.strip_prefix("<!--") {
            comment.split_once("-->").map(|(_, after)| after)
        } else if let Some(instruction) = rest.strip_prefix("<?") {
            instruction.split_once("?>").map(|(_, after)| after)
        } else if let Some(doctype) = rest.strip_prefix("<!DOCTYPE") {
            after_doctype(doctype)
        } else {
            return rest;
        };
        let Some(after) = after else {
            return "";
        };
        rest = after;
    }
}

/// What follows the first `>` outside quotes. A `[` outside quotes first skips to the next `]`,
/// whatever stands between.
fn after_doctype(doctype: &str) -> Option<&str> {
    let mut quote = None;
    let mut chars = doctype.chars();
    while let Some(c) = chars.next() {
        match quote {
            Some(q) if c == q => quote = None,
            None if c == '"' || c == '\'' => quote = Some(c),
            None if c == '[' => {
                chars.find(|&c| c == ']')?;
            }
            None if c == '>' => return Some(chars.as_str()),
            _ => {}
        }
    }
    None
}

/// Whether any element of `document` sits deeper than `MAX_DEPTH`; a list, as depth is the danger.
/// The backstop should `nesting` ever read a text otherwise than sxd: evaluating it would abort.
fn too_deep(document: Document) -> bool {
    let roots = document.root().children();
    let mut todo: Vec<_> = roots
        .iter()
        .filter_map(|c| c.element().map(|e| (e, 1)))
        .collect();
    while let Some((element, depth)) = todo.pop() {
        if depth > MAX_DEPTH {
            return true;
        }
        let children = element.children();
        todo.extend(
            children
                .iter()
                .filter_map(|c| c.element().map(|e| (e, depth + 1))),
        );
    }
    false
}

/// Whether a JSON key, XML element or response header is named like a credential, ignoring case,
/// `-` and `_`.
fn credential_name(name: &str) -> bool {
    const WORDS: [&str; 6] = ["token", "session", "jwt", "secret", "password", "apikey"];
    let name: String = name
        .chars()
        .filter(|c| !matches!(c, '-' | '_'))
        .map(|c| c.to_ascii_lowercase())
        .collect();
    matches!(name.as_str(), "sid" | "setcookie" | "authorization")
        || WORDS.iter().any(|word| name.contains(word))
}

/// The value of a `Set-Cookie` header: what stands between the first `=` and the first `;`.
fn cookie_value(header: &str) -> &str {
    let pair = header.split(';').next().unwrap_or_default();
    let value = pair.split_once('=').map_or(pair, |(_, value)| value);
    value.trim().trim_matches('"')
}

/// Every scalar in a reply that its own name marks as a credential: response headers, JSON keys
/// and XML elements by local name. A boolean or `null` holds no secret, and masking `true` would
/// rewrite every other `true` in the reply. A body that is neither JSON nor XML yields only headers.
/// Each value comes once, and a value too short to mask is left out.
///
/// # Errors
///
/// Returns why the reply is withheld when it holds more than one reply may add to the mask, or is
/// XML nested too deeply to be checked.
pub fn credential_values(headers: &[(String, String)], body: &str) -> Result<Vec<String>, String> {
    let mut found: Vec<String> = headers
        .iter()
        .filter(|(name, _)| credential_name(name))
        .map(|(name, value)| {
            if name.eq_ignore_ascii_case("set-cookie") {
                cookie_value(value).to_owned()
            } else {
                value.clone()
            }
        })
        .collect();
    if let Ok(json) = serde_json::from_str::<Json>(&quote_numbers(body)) {
        json_credentials(&json, &mut found);
    } else {
        xml_credentials(body, &mut found)?;
    }
    distinct_within_limits(found)
}

/// `values` once each, without those too short to mask, and then the other forms of each that a later
/// reply may hold: without its padding, and a number as `serde_json` writes it, because an object
/// passed on whole holds `12345.10` as `12345.1`. These extra values don't count towards the limits.
///
/// # Errors
///
/// Returns why the reply is withheld when `values` is more than one reply may add to the mask.
pub(crate) fn within_limits(values: Vec<String>) -> Result<Vec<String>, String> {
    let mut values = distinct_within_limits(values)?;
    // Collected before any is added: a reserialized number can change again, without end.
    let others: Vec<String> = values
        .iter()
        .flat_map(|v| {
            // An XML reply may also pad with `&#xA0;`.
            let cut = [v.trim_matches(PADDING), v.trim()].map(str::to_owned);
            cut.into_iter().chain(reserialized(v))
        })
        .collect();
    for text in others {
        if maskable(&text) && !values.contains(&text) {
            values.push(text);
        }
    }
    Ok(values)
}

/// What `serde_json` writes for `value` when it is a JSON number, padded or not.
fn reserialized(value: &str) -> Option<String> {
    let number: serde_json::Number = serde_json::from_str(value).ok()?;
    Some(number.to_string())
}

/// `values` once each, without those too short to mask, or why they are too many.
fn distinct_within_limits(mut values: Vec<String>) -> Result<Vec<String>, String> {
    values.retain(|value| maskable(value));
    values.sort_unstable();
    values.dedup();
    let bytes: usize = values.iter().map(String::len).sum();
    if values.len() > MAX_VALUES || bytes > MAX_VALUE_BYTES {
        return Err(format!(
            "this reply holds {} values to mask, {bytes} bytes in all. One reply may add at most {MAX_VALUES} values and {MAX_VALUE_BYTES} bytes to the mask, because masking time grows with their number.",
            values.len()
        ));
    }
    Ok(values)
}

/// Walks with a list, not recursion, as a reply decides how deep it goes. Expects the text of
/// `quote_numbers`, in which a number is a string.
fn json_credentials(json: &Json, found: &mut Vec<String>) {
    let mut todo = vec![json];
    while let Some(value) = todo.pop() {
        match value {
            Json::Object(fields) => {
                for (key, value) in fields {
                    match value {
                        Json::String(s) if credential_name(key) => found.push(s.clone()),
                        other => todo.push(other),
                    }
                }
            }
            Json::Array(items) => todo.extend(items),
            _ => {}
        }
    }
}

/// An element is a scalar when it holds only text.
///
/// # Errors
///
/// Returns why the reply is withheld when it is nested too deeply to be checked.
fn xml_credentials(body: &str, found: &mut Vec<String>) -> Result<(), String> {
    let deep = || {
        format!(
            "this reply nests its tags deeper than {MAX_DEPTH} levels, so it cannot be checked for credentials."
        )
    };
    match nesting(body) {
        Nesting::Fine => {}
        Nesting::TooDeep => return Err(deep()),
        Nesting::DeepButBroken => return Ok(()),
    }
    let Ok(package) = sxd_document::parser::parse(body) else {
        return Ok(());
    };
    let document = package.as_document();
    if too_deep(document) {
        return Err(deep());
    }
    let roots = document.root().children();
    let mut todo: Vec<_> = roots.iter().filter_map(|c| c.element()).collect();
    while let Some(element) = todo.pop() {
        let children = element.children();
        let before = todo.len();
        todo.extend(children.iter().filter_map(|c| c.element()));
        if todo.len() == before && credential_name(element.name().local_part()) {
            let text: String = children
                .iter()
                .filter_map(|c| c.text())
                .map(|t| t.text())
                .collect();
            found.push(text.trim_matches(PADDING).to_owned());
        }
    }
    Ok(())
}

/// Whether the path has a `:` outside quotes that is not part of `::`. sxd-xpath panics on a
/// prefix it has no namespace for, so such a path is refused before it is evaluated.
fn has_prefix(path: &str) -> bool {
    let bytes = path.as_bytes();
    let mut quote = None;
    for (i, &c) in bytes.iter().enumerate() {
        match quote {
            Some(q) if c == q => quote = None,
            None if c == b'"' || c == b'\'' => quote = Some(c),
            None if c == b':'
                && bytes.get(i + 1) != Some(&b':')
                && bytes[..i].last() != Some(&b':') =>
            {
                return true;
            }
            _ => {}
        }
    }
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    const SOAP: &str = "<soap:Envelope xmlns:soap=\"http://schemas.xmlsoap.org/soap/envelope/\"><soap:Body><ns2:getAuthResponse xmlns:ns2=\"http://dpd.com/common/service/types/LoginService/2.0\"><return><authToken>T1</authToken></return></ns2:getAuthResponse></soap:Body></soap:Envelope>";

    #[test]
    fn xpath_bare_name_on_unqualified_element() {
        assert_eq!(from_body(SOAP, "//authToken"), Ok("T1".into()));
    }

    #[test]
    fn xpath_local_name_reaches_namespaced() {
        let path = "//*[local-name()='getAuthResponse']/return/authToken";
        assert_eq!(from_body(SOAP, path), Ok("T1".into()));
    }

    #[test]
    fn xpath_no_match_is_an_error() {
        let err = from_body(SOAP, "//missing").unwrap_err();
        assert!(err.contains("//missing"), "{err}");
    }

    #[test]
    fn xpath_prefixed_name_is_an_error_not_a_panic() {
        let err = from_body(SOAP, "//ns2:authToken").unwrap_err();
        assert!(err.contains("local-name()"), "{err}");
    }

    #[test]
    fn xpath_axis_is_not_a_prefix() {
        assert_eq!(from_body(SOAP, "//self::authToken"), Ok("T1".into()));
    }

    #[test]
    fn xpath_colon_inside_quotes_is_not_a_prefix() {
        let xml = "<a x=\"p:q\"/>";
        assert_eq!(from_body(xml, "//a[@x='p:q']/@x"), Ok("p:q".into()));
    }

    #[test]
    fn xpath_attribute_yields_its_value() {
        let xml = "<a><b id=\"7\">x</b></a>";
        assert_eq!(from_body(xml, "//b/@id"), Ok("7".into()));
    }

    #[test]
    fn xpath_functions_that_compute_are_refused() {
        for path in [
            "substring(//authToken,1,2)",
            "translate(//authToken,'T','X')",
            "concat(//authToken,'x')",
            "count(//authToken)",
            "boolean(//authToken)",
            "//authToken[contains(.,'T')]",
            "//authToken[ starts-with (.,'T') ]",
            "-string-length(//authToken)",
            "1-substring(//authToken,2)",
        ] {
            let err = from_body(SOAP, path).unwrap_err();
            assert!(err.contains("selects a value"), "{path}: {err}");
        }
    }

    #[test]
    fn xpath_result_that_is_not_a_node_set_is_refused() {
        let xml = "<r><echo>12345678</echo><sid>00012345</sid><pin>12345</pin></r>";
        for path in ["//echo+1", "//sid - 0", "//pin=12345", "'text'", "1"] {
            let err = from_body(xml, path).unwrap_err();
            assert!(err.contains("selects a value"), "{path}: {err}");
        }
    }

    #[test]
    fn xpath_parent_element_or_document_root_is_refused() {
        let xml = "<r><echo>12345678</echo><sid>00012345</sid></r>";
        for path in ["//r", "/", "/*", "//*", "//echo/.."] {
            let err = from_body(xml, path).unwrap_err();
            assert!(err.contains("selects a value"), "{path}: {err}");
            assert!(err.contains("leaf element"), "{path}: {err}");
        }
    }

    #[test]
    fn xpath_leaf_nodes_return_their_own_text() {
        for (path, want) in [
            ("//authToken", "T1"),
            ("//*[local-name()='authToken']", "T1"),
            ("//authToken/text()", "T1"),
            ("(//authToken)[1]", "T1"),
            ("//comment()", "note"),
        ] {
            let xml = SOAP.replace("<return>", "<return><!--note-->");
            assert_eq!(from_body(&xml, path), Ok(want.into()), "{path}");
        }
        assert_eq!(from_body("<a b=\"v\"/>", "/a/@b"), Ok("v".into()));
        assert_eq!(from_body("<a>x<!--c-->y</a>", "/a"), Ok("xy".into()));
    }

    #[test]
    fn xpath_paths_that_only_select_still_work() {
        let xml = "<a x=\"f(y)\"><b>1</b><b>2</b></a>";
        for (path, want) in [
            ("//*[local-name()='authToken']", "T1"),
            ("//*[name()='authToken']", "T1"),
            ("//authToken/text()", "T1"),
            ("(//authToken)[1]", "T1"),
            ("//return[authToken or (x)]/authToken", "T1"),
        ] {
            assert_eq!(from_body(SOAP, path), Ok(want.into()), "{path}");
        }
        assert_eq!(from_body(xml, "//a[@x='f(y)']/@x"), Ok("f(y)".into()));
        assert_eq!(from_body(xml, "//a[@x=\"f(y)\"]/b[2]"), Ok("2".into()));
    }

    #[test]
    fn jsonpath_filter_is_refused() {
        let body = r#"{"a":[{"b":"c"}]}"#;
        for path in ["$.a[?@.b=='c']", "$..[?@.b]", "$.a[0,?@.b]"] {
            let err = from_body(body, path).unwrap_err();
            assert!(err.contains("selects a value"), "{path}: {err}");
        }
    }

    #[test]
    fn jsonpath_question_mark_in_a_quoted_name_is_not_a_filter() {
        assert_eq!(from_body(r#"{"a?b":"c"}"#, "$['a?b']"), Ok("c".into()));
    }

    fn on_a_small_stack(xml: String, path: String) -> Result<String, String> {
        std::thread::Builder::new()
            .stack_size(2 * 1024 * 1024)
            .spawn(move || from_body(&xml, &path))
            .unwrap()
            .join()
            .unwrap()
    }

    fn nested(levels: usize) -> String {
        format!("{}x{}", "<a>".repeat(levels), "</a>".repeat(levels))
    }

    #[test]
    fn xml_nested_past_the_limit_is_refused_without_aborting() {
        let err = on_a_small_stack(nested(20_000), "/a".into()).unwrap_err();
        assert!(err.contains("256"), "{err}");
    }

    #[test]
    fn xml_at_the_nesting_limit_is_read() {
        assert_eq!(
            on_a_small_stack(nested(256), "//a/text()".into()),
            Ok("x".into())
        );
        let err = on_a_small_stack(nested(257), "//a/text()".into()).unwrap_err();
        assert!(err.contains("256"), "{err}");
    }

    #[test]
    fn several_matches_take_the_first() {
        assert_eq!(from_body("<a><b>1</b><b>2</b></a>", "//b"), Ok("1".into()));
        assert_eq!(from_body("{\"a\":[1,2]}", "$.a[*]"), Ok("1".into()));
    }

    #[test]
    fn jsonpath_string_and_number() {
        let body = "{\"token\":\"T\",\"n\":5}";
        assert_eq!(from_body(body, "$.token"), Ok("T".into()));
        assert_eq!(from_body(body, "$.n"), Ok("5".into()));
    }

    #[test]
    fn jsonpath_object_comes_back_as_json() {
        assert_eq!(
            from_body("{\"o\":{\"a\":1}}", "$.o"),
            Ok("{\"a\":1}".into())
        );
    }

    #[test]
    fn jsonpath_no_match_is_an_error() {
        let err = from_body("{\"a\":1}", "$.b").unwrap_err();
        assert!(err.contains("$.b"), "{err}");
    }

    const NONE: [&str; 0] = [];

    fn credentials(body: &str) -> Vec<String> {
        let mut values = credential_values(&[], body).unwrap();
        values.sort();
        values
    }

    #[test]
    fn credential_names_ignore_case_dashes_and_underscores() {
        for name in [
            "token",
            "access_token",
            "X-Auth-Token",
            "sessionId",
            "JWT",
            "client-secret",
            "PassWord",
            "api_key",
            "API-Key",
            "SID",
            "Set-Cookie",
            "authorization",
        ] {
            assert!(credential_name(name), "{name}");
        }
        for name in ["delisId", "inside", "shipmentNumber", "Authorized", "id"] {
            assert!(!credential_name(name), "{name}");
        }
    }

    #[test]
    fn json_scalars_named_like_credentials_are_found_at_any_depth() {
        let body = r#"{"a":{"token":"TOK1","n":"keep"},"list":[{"sid":12345}],"apiKey":"KEY2"}"#;
        assert_eq!(credentials(body), ["12345", "KEY2", "TOK1"]);
    }

    #[test]
    fn numbers_keep_the_text_the_reply_wrote() {
        for number in [
            "18446744073709551616",
            "1.5e10",
            "12345.10",
            "-0",
            "12345",
            "-12345",
        ] {
            let body = format!(r#" {{"x":[1,{{"token": {number} }}], "a\"b":0.10}} "#);
            assert_eq!(from_body(&body, "$.x[1].token"), Ok(number.into()));
            assert_eq!(from_body(&body, r#"$['a"b']"#), Ok("0.10".into()));
            if number.len() >= 4 {
                assert_eq!(credentials(&body), [number]);
            }
        }
    }

    #[test]
    fn a_number_is_reserialized_once_and_also_without_its_padding() {
        // Reserializing the second again would give 0.114007148193232.
        let long = "0.11400714819323198485";
        assert_eq!(
            within_limits(vec![long.into()]).unwrap(),
            [long, "0.11400714819323199"]
        );
        for text in [" 12345.10", "12345.10\n"] {
            assert_eq!(
                within_limits(vec![text.into()]).unwrap(),
                [text, "12345.10", "12345.1"]
            );
        }
    }

    #[test]
    fn numbers_in_a_nested_reply_are_read_in_linear_time() {
        let body = format!(
            r#"{}{}{{"token":1.5e10}}{}"#,
            "[".repeat(120),
            "1.25,".repeat(400_000),
            "]".repeat(120)
        );
        let start = std::time::Instant::now();
        assert_eq!(credentials(&body), ["1.5e10"]);
        assert!(start.elapsed().as_secs() < 5, "{:?}", start.elapsed());
        assert_eq!(
            credentials(r#"{"token":"abcd-secret","x":1e999}"#),
            ["abcd-secret"]
        );
    }

    #[test]
    fn only_scalars_count() {
        let body = r#"{"session":{"id":"keep"},"tokens":["keep"],"tokenValid":true,"jwt":null}"#;
        assert_eq!(credentials(body), NONE);
        assert_eq!(credentials("<a><session><id>keep</id></session></a>"), NONE);
    }

    #[test]
    fn xml_elements_match_by_local_name_and_lose_outer_space() {
        let body = "<a xmlns:n=\"urn:n\"><n:authToken>\n  TOK1\n</n:authToken><id>keep</id></a>";
        assert_eq!(credentials(body), ["TOK1"]);
    }

    #[test]
    fn text_that_is_neither_json_nor_xml_has_no_credentials() {
        assert_eq!(credentials("token=abcd"), NONE);
    }

    #[test]
    fn headers_named_like_credentials_are_found() {
        let headers = [
            ("x-auth-token".to_string(), "TOK1".to_string()),
            ("content-type".to_string(), "text/plain".to_string()),
        ];
        assert_eq!(credential_values(&headers, "").unwrap(), ["TOK1"]);
    }

    #[test]
    fn set_cookie_yields_the_cookie_value() {
        for (header, want) in [
            ("SID=abc123; Path=/; HttpOnly", "abc123"),
            ("a=b64==; Secure", "b64=="),
            ("a=\"quoted\"", "quoted"),
            ("bare", "bare"),
        ] {
            let headers = [("Set-Cookie".to_string(), header.to_string())];
            assert_eq!(credential_values(&headers, "").unwrap(), [want], "{header}");
        }
    }

    fn tokens(values: &[String]) -> String {
        let items: Vec<_> = values
            .iter()
            .map(|v| serde_json::json!({"token": v}))
            .collect();
        Json::Array(items).to_string()
    }

    #[test]
    fn the_limits_count_distinct_maskable_values() {
        let numbered: Vec<_> = (0..MAX_VALUES).map(|n| format!("tok-{n:04}")).collect();
        assert_eq!(credentials(&tokens(&numbered)).len(), MAX_VALUES);
        let mut repeated = numbered.clone();
        repeated.extend(numbered.clone());
        assert_eq!(credentials(&tokens(&repeated)).len(), MAX_VALUES);
        let mut too_short = numbered.clone();
        too_short.extend((0..500).map(|n| n.to_string()));
        assert_eq!(credentials(&tokens(&too_short)).len(), MAX_VALUES);
        let mut one_more = numbered;
        one_more.push("tok-over".into());
        assert!(credential_values(&[], &tokens(&one_more)).is_err());
    }

    #[test]
    fn the_byte_limit_is_inclusive() {
        let fits = [
            "a".repeat(MAX_VALUE_BYTES / 2),
            "b".repeat(MAX_VALUE_BYTES / 2),
        ];
        assert_eq!(credentials(&tokens(&fits)).len(), 2);
        let over = [
            "a".repeat(MAX_VALUE_BYTES / 2),
            "b".repeat(MAX_VALUE_BYTES / 2 + 1),
        ];
        assert!(credential_values(&[], &tokens(&over)).is_err());
    }

    #[test]
    fn invalid_body_or_path_is_an_error() {
        assert!(from_body("<a>", "//a").is_err());
        assert!(from_body("not json", "$.a").is_err());
        assert!(from_body("{\"a\":1}", "$[").is_err());
        assert!(from_body("<a/>", "//[").is_err());
    }

    #[test]
    fn xpath_nested_or_long_past_the_limit_is_refused_without_aborting() {
        let nest =
            |open: &str, close: &str, n| format!("//a{}a{}", open.repeat(n), close.repeat(n));
        for path in [
            nest("[", "]", 20_000),
            format!("{}//a{}", "(".repeat(20_000), ")".repeat(20_000)),
            format!("//a{}", "|//a".repeat(20_000)),
            format!("{}1", "-".repeat(20_000)),
        ] {
            let err = on_a_small_stack("<a>x</a>".into(), path).unwrap_err();
            assert!(err.contains("1000 characters") && err.len() < 300, "{err}");
        }
        for path in [
            format!("{}//a{}", "(".repeat(33), ")".repeat(33)),
            format!("//a{}{}", "[a".repeat(33), "]".repeat(33)),
        ] {
            let err = on_a_small_stack("<a>x</a>".into(), path).unwrap_err();
            assert!(err.contains("32 levels"), "{err}");
        }
    }

    #[test]
    fn xpath_at_the_limits_is_read() {
        let path = format!("{}//a{}", "(".repeat(32), ")".repeat(32));
        assert_eq!(on_a_small_stack("<a>x</a>".into(), path), Ok("x".into()));
        let quoted = format!("//a[@b='{}']", "(".repeat(40));
        assert_eq!(
            from_body(&format!("<a b='{}'>x</a>", "(".repeat(40)), &quoted),
            Ok("x".into())
        );
        let longest = format!("//a[@b='{}']", "b".repeat(1000 - 10));
        assert!(
            from_body("<a/>", &longest)
                .unwrap_err()
                .contains("matches nothing")
        );
        // Both limits at once need the most stack; the result is a number, so it is refused, but only after it was evaluated.
        let worst = format!(
            "{}{}1{}",
            "(".repeat(32),
            "-".repeat(1000 - 65),
            ")".repeat(32)
        );
        assert!(
            on_a_small_stack("<a>x</a>".into(), worst)
                .unwrap_err()
                .contains("computed result")
        );
    }

    #[test]
    fn brackets_side_by_side_are_not_nested() {
        let steps = "/*[local-name()='a']".repeat(17);
        let body = format!("{}x{}", "<a>".repeat(17), "</a>".repeat(17));
        assert_eq!(from_body(&body, &steps), Ok("x".into()));
        assert_eq!(
            from_body("<a>x</a>", &format!("//a{}", "[1]".repeat(40))),
            Ok("x".into())
        );
    }

    #[test]
    fn deep_xml_is_refused_before_it_is_parsed() {
        let started = std::time::Instant::now();
        assert!(
            on_a_small_stack(nested(40_000), "/a".into())
                .unwrap_err()
                .contains("256")
        );
        assert!(
            credential_values(&[], &nested(40_000))
                .unwrap_err()
                .contains("256")
        );
        assert_eq!(credentials(&"<a>".repeat(40_000)), NONE);
        assert!(started.elapsed() < std::time::Duration::from_secs(3));
    }

    #[test]
    fn what_only_looks_deep_is_not_withheld() {
        let html = format!("<html><body>{}</body></html>", "<br>".repeat(400));
        let wide = format!("<r>{}<token>TOK1</token></r>", "<a/>".repeat(400));
        let hidden = format!(
            "<r><!--{0}--><![CDATA[{0}]]><?p {0}?><a b=\"{1}\"/><token>TOK1</token></r>",
            "<a>".repeat(400),
            ">".repeat(9)
        );
        assert_eq!(credentials(&html), NONE);
        assert_eq!(credentials(&wide), ["TOK1"]);
        assert_eq!(credentials(&hidden), ["TOK1"]);
    }

    /// quick-xml ends a DOCTYPE at another place than sxd, so `after_prolog` ends it.
    #[test]
    fn a_doctype_is_skipped_where_the_parser_ends_it() {
        let started = std::time::Instant::now();
        for doctype in [
            "<!DOCTYPE a [<]>",
            "<!DOCTYPE a [<!ENTITY x \"y\">]>",
            "<!DOCTYPE a []>",
            "<!DOCTYPE a SYSTEM \">\" [<]>",
            "<!DOCTYPE a SYSTEM '\"' [<]>",
            "<!--<!DOCTYPE a>--><!DOCTYPE a [<]>",
            "<?p <!DOCTYPE a>?><!DOCTYPE a [<]>",
            "<!DOCTYPE a><!DOCTYPE a [<]>",
            "<!--<!DOCTYPE '--><!DOCTYPE a [<]>",
            "<!DOCTYPE a [><b]>",
            "<!DOCTYPE a [']>",
        ] {
            let body = |levels| {
                format!(
                    "<?xml version=\"1.0\"?>{doctype}{}<token>TOK1</token>{}",
                    "<a>".repeat(levels),
                    "</a>".repeat(levels)
                )
            };
            assert_eq!(credentials(&body(2)), ["TOK1"], "{doctype}");
            assert_eq!(
                from_body(&body(2), "//token"),
                Ok("TOK1".into()),
                "{doctype}"
            );
            assert!(
                credential_values(&[], &body(40_000))
                    .unwrap_err()
                    .contains("256"),
                "{doctype}"
            );
            assert!(
                from_body(&body(40_000), "//token")
                    .unwrap_err()
                    .contains("256"),
                "{doctype}"
            );
        }
        assert_eq!(
            credentials(
                "<a><!--<!DOCTYPE a [--><![CDATA[<!DOCTYPE a [<]>]]><token>TOK1</token></a>"
            ),
            ["TOK1"]
        );
        assert_eq!(
            credentials("<!DOCTYPE html><html><body>[<br></body></html>"),
            NONE
        );
        // A comment may begin with `>`; its end is searched after `<!--`.
        assert_eq!(
            credentials(&format!(
                "<?xml version=\"1.0\"?><!-->{}--><r><token>TOK1</token></r>",
                "<a>".repeat(300)
            )),
            ["TOK1"]
        );
        // Two documents in a row are not XML, but too deep to be shown unchecked.
        assert!(
            credential_values(&[], &format!("<r/>{}", nested(300)))
                .unwrap_err()
                .contains("256")
        );
        // A wrong end of a DOCTYPE shows only here: the check after the parse gives the same answers, in 15 seconds and more.
        assert!(started.elapsed() < std::time::Duration::from_secs(10));
    }

    /// A deep reply sxd would read must never count as broken: it would be shown unchecked.
    #[test]
    fn deep_xml_the_parser_reads_is_never_called_broken() {
        for inner in [
            "<t>x</t >",
            "<t\n>x</t>",
            "<t b='\"' c=\"'\">x</t>",
            "<t>a>b\"c'd</t>",
            "<t>x<!--->y--></t>",
            "<t b='>'>x</t>",
            "<t/>",
            "<t b='1' />",
            "<t><![CDATA[a]]]]></t>",
            "<t><?p <b> ?></t>",
            "<n:t xmlns:n='u'>x</n:t>",
        ] {
            for (before, after) in [
                ("", ""),
                (" \n", ""),
                ("<?xml version=\"1.0\"?>\n", ""),
                ("", "<!--c-->\n"),
            ] {
                let deep = |n| {
                    format!(
                        "{before}{}{inner}{}{after}",
                        "<a>".repeat(n),
                        "</a>".repeat(n)
                    )
                };
                assert!(sxd_document::parser::parse(&deep(2)).is_ok(), "{inner}");
                assert!(credential_values(&[], &deep(256)).is_err(), "{inner}");
            }
        }
    }
}
