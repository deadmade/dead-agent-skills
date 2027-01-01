//! Escaping of substituted values, and removal of every form of a secret from text.

use base64::Engine as _;
use base64::engine::general_purpose::STANDARD;
use encoding_rs::mem::decode_latin1;
use encoding_rs::{Encoding, UTF_8, WINDOWS_1252};
use std::collections::{HashMap, HashSet};
use std::fmt::Write as _;
use std::ops::Range;
use std::time::Instant;

/// A shorter value is left alone: masking it would rewrite unrelated text.
const MIN_CHARS: usize = 4;

const XML: [(char, &str); 5] = [
    ('&', "&amp;"),
    ('<', "&lt;"),
    ('>', "&gt;"),
    ('"', "&quot;"),
    ('\'', "&apos;"),
];

/// Where a substituted value lands, which decides how it is escaped.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Place {
    Url,
    Form,
    Xml,
    Json,
    Other,
}

/// `value` escaped for `place`.
#[must_use]
pub fn escape(value: &str, place: Place) -> String {
    match place {
        Place::Url | Place::Form => value
            .chars()
            .map(|c| {
                if unreserved(c) {
                    c.to_string()
                } else {
                    percent(c)
                }
            })
            .collect(),
        Place::Xml => value
            .chars()
            .map(|c| xml_entity(c).map_or_else(|| c.to_string(), String::from))
            .collect(),
        Place::Json => {
            let quoted = serde_json::Value::String(value.into()).to_string();
            quoted[1..quoted.len() - 1].to_string()
        }
        Place::Other => value.to_string(),
    }
}

/// RFC 3986's unreserved set, the only characters a percent-encoding leaves as they are.
fn unreserved(c: char) -> bool {
    c.is_ascii_alphanumeric() || "-._~".contains(c)
}

/// The percent-encoding of a character outside the unreserved set.
fn percent(c: char) -> String {
    let mut buf = [0; 4];
    c.encode_utf8(&mut buf)
        .bytes()
        .fold(String::new(), |mut out, b| {
            let _ = write!(out, "%{b:02X}");
            out
        })
}

fn xml_entity(c: char) -> Option<&'static str> {
    XML.iter().find(|(x, _)| *x == c).map(|(_, entity)| *entity)
}

/// The number that exactly `len` hex digits write at byte `at` of `text`.
fn hex(text: &str, at: usize, len: usize) -> Option<u32> {
    let digits = text.get(at..at + len)?;
    // `from_str_radix` alone would take a sign.
    if !digits.bytes().all(|b| b.is_ascii_hexdigit()) {
        return None;
    }
    u32::from_str_radix(digits, 16).ok()
}

/// Where a long run of an entity's leading zeros ends, by its start, so a hostile reply can't make
/// every secret count the same zeros again.
type Zeros = HashMap<usize, usize>;

/// The character that a numeric entity (`&#39;`, `&#x27;`) at byte `at` of `text` means, and its end.
fn numeric_entity(text: &str, at: usize, zeros: &mut Zeros) -> Option<(char, usize)> {
    let body = text[at..].strip_prefix("&#")?;
    let (digits, radix) = body
        .strip_prefix(['x', 'X'])
        .map_or((body, 10), |digits| (digits, 16));
    let start = text.len() - digits.len();
    let after_zeros = zeros.get(&start).copied().unwrap_or_else(|| {
        let count = digits.bytes().take_while(|b| *b == b'0').count();
        // A short run is counted faster than looked up.
        if count > 16 {
            zeros.insert(start, start + count);
        }
        start + count
    });
    let mut n = 0;
    for (i, c) in text[after_zeros..].char_indices() {
        let end = after_zeros + i;
        if c == ';' && end > start {
            return Some((char::from_u32(n)?, end + 1));
        }
        n = n * radix + c.to_digit(radix)?;
        if n > u32::from(char::MAX) {
            return None;
        }
    }
    None
}

/// The character that a JSON escape at byte `at` of `text` means, and its end.
fn json_escape(text: &str, at: usize) -> Option<(char, usize)> {
    let c = match text.as_bytes().get(at + 1)? {
        b'"' => '"',
        b'\\' => '\\',
        b'/' => '/',
        b'n' => '\n',
        b'r' => '\r',
        b't' => '\t',
        b'b' => '\u{8}',
        b'f' => '\u{c}',
        b'u' => {
            let unit = |at: usize| {
                let unit = text.get(at..)?.starts_with("\\u").then_some(at + 2)?;
                u16::try_from(hex(text, unit, 4)?).ok()
            };
            let units = [Some(unit(at)?), unit(at + 6)];
            let c = char::decode_utf16(units.into_iter().flatten())
                .next()?
                .ok()?;
            return Some((c, at + 6 * c.len_utf16()));
        }
        _ => return None,
    };
    Some((c, at + 2))
}

/// Fills `out` with every character that `text` can mean at byte `at`, each with the byte where its
/// spelling ends: as it is, form-encoded, as an XML entity, as a JSON escape or percent-encoded.
fn readings(text: &str, at: usize, zeros: &mut Zeros, out: &mut Vec<(char, usize)>) {
    out.clear();
    let rest = &text[at..];
    let Some(c) = rest.chars().next() else {
        return;
    };
    out.push((c, at + c.len_utf8()));
    match c {
        // A form-encoded body writes a space as `+`.
        '+' => out.push((' ', at + 1)),
        '&' => {
            out.extend(
                XML.iter()
                    .filter(|(_, entity)| rest.starts_with(entity))
                    .map(|(c, entity)| (*c, at + entity.len())),
            );
            out.extend(numeric_entity(text, at, zeros));
        }
        '\\' => out.extend(json_escape(text, at)),
        '%' => {
            let byte = |at: usize| {
                let digits = text.get(at..)?.starts_with('%').then_some(at + 1)?;
                u8::try_from(hex(text, digits, 2)?).ok()
            };
            let mut bytes = [0; 4];
            for n in 0..bytes.len() {
                let Some(b) = byte(at + 3 * n) else {
                    break;
                };
                bytes[n] = b;
                if let Ok(s) = std::str::from_utf8(&bytes[..=n]) {
                    out.extend(s.chars().map(|c| (c, at + 3 * (n + 1))));
                    break;
                }
            }
            // The same byte can be a whole character of a Latin-1 reply.
            if bytes[0] >= 0xA0 {
                out.push((char::from(bytes[0]), at + 3));
            }
        }
        _ => {}
    }
}

const CDATA_OPEN: &str = "<![CDATA[";
const CDATA_CLOSE: &str = "]]>";

/// The first and the last CDATA mark that a match skipped.
#[derive(Clone, Copy, Default)]
struct Cdata {
    first: Option<&'static str>,
    last: Option<&'static str>,
}

impl Cdata {
    fn one(mark: &'static str) -> Self {
        Self {
            first: Some(mark),
            last: Some(mark),
        }
    }

    fn then(self, next: Self) -> Self {
        Self {
            first: self.first.or(next.first),
            last: next.last.or(self.last),
        }
    }
}

/// A place in the text that a match has reached.
#[derive(Clone, Copy)]
struct Reached {
    at: usize,
    cdata: Cdata,
}

/// The time ran out before the text was read, which says nothing about whether a value stands in it.
struct OutOfTime;

/// Looks at the time only every so many steps, because a look costs more than most steps.
struct Clock {
    until: Option<Instant>,
    steps: u32,
}

impl Clock {
    fn step(&mut self) -> Result<(), OutOfTime> {
        let look = self.steps.is_multiple_of(64);
        self.steps = self.steps.wrapping_add(1);
        if look && self.until.is_some_and(|until| Instant::now() >= until) {
            return Err(OutOfTime);
        }
        Ok(())
    }
}

/// The rows of comments, instructions and CDATA marks in one text, which can split a value. It
/// remembers what it has read, so a hostile reply can't make it read the same markup again.
struct Gaps<'t> {
    text: &'t str,
    /// For every mark of a row read so far, the end of the row and the CDATA marks up to there.
    rows: HashMap<usize, Reached>,
    /// Every place where a comment or an instruction can end, in order.
    comment_ends: Vec<usize>,
    instruction_ends: Vec<usize>,
    /// The contents of the CDATA sections, in order. In them `<![CDATA[` is text, and so is a
    /// comment or an instruction that doesn't end there.
    sections: Vec<Range<usize>>,
    zeros: Zeros,
    /// Steps on in every loop over the text or a value: one comparison alone can take minutes.
    clock: Clock,
}

impl<'t> Gaps<'t> {
    fn new(text: &'t str, until: Option<Instant>) -> Result<Self, OutOfTime> {
        let mut gaps = Self {
            text,
            rows: HashMap::new(),
            comment_ends: places(text, "-->"),
            instruction_ends: places(text, "?>"),
            sections: Vec::new(),
            zeros: Zeros::new(),
            clock: Clock { until, steps: 0 },
        };
        gaps.sections = gaps.find_sections()?;
        Ok(gaps)
    }

    /// The contents of every CDATA section that ends and doesn't stand in a comment or an instruction.
    fn find_sections(&mut self) -> Result<Vec<Range<usize>>, OutOfTime> {
        let closes = places(self.text, CDATA_CLOSE);
        let mut sections = Vec::new();
        let mut at = 0;
        while let Some(i) = self.text[at..].find('<') {
            self.clock.step()?;
            at += i;
            let Some(mark) = self.mark(at) else {
                at += 1;
                continue;
            };
            at = mark.at;
            if mark.cdata.last == Some(CDATA_OPEN)
                && let Some(close) = next_place(&closes, at)
            {
                sections.push(at..close);
                at = close;
            }
        }
        Ok(sections)
    }

    /// Where the row of marks that starts at byte `at` ends; `None` when none starts there.
    fn row(&mut self, at: usize) -> Result<Option<Reached>, OutOfTime> {
        let mut marks = Vec::new();
        let mut end = at;
        let mut row = loop {
            // Checked first, because this runs for nearly every character of a match.
            if !matches!(self.text.as_bytes().get(end), Some(b'<' | b']')) {
                break None;
            }
            if let Some(&known) = self.rows.get(&end) {
                break Some(known);
            }
            let Some(mark) = self.mark(end) else {
                break None;
            };
            self.clock.step()?;
            marks.push((end, mark.cdata));
            end = mark.at;
        }
        .unwrap_or(Reached {
            at: end,
            cdata: Cdata::default(),
        });
        for (start, cdata) in marks.into_iter().rev() {
            row.cdata = cdata.then(row.cdata);
            self.rows.insert(start, row);
        }
        Ok((row.at > at).then_some(row))
    }

    /// The end of the one mark at byte `at`.
    fn mark(&self, at: usize) -> Option<Reached> {
        let rest = &self.text[at..];
        let begun = self.sections.partition_point(|s| s.start <= at);
        let section = self.sections[..begun].last().filter(|s| at < s.end);
        for mark in [CDATA_OPEN, CDATA_CLOSE] {
            if section.is_none() && rest.starts_with(mark) {
                return Some(Reached {
                    at: at + mark.len(),
                    cdata: Cdata::one(mark),
                });
            }
        }
        let end = if rest.starts_with("<!--") {
            next_place(&self.comment_ends, at + 4)? + 3
        } else if rest.starts_with("<?") {
            next_place(&self.instruction_ends, at + 2)? + 2
        } else {
            return None;
        };
        section.is_none_or(|s| end <= s.end).then_some(Reached {
            at: end,
            cdata: Cdata::default(),
        })
    }
}

/// Every place where `what` stands in `text`.
fn places(text: &str, what: &str) -> Vec<usize> {
    text.match_indices(what).map(|(i, _)| i).collect()
}

/// The first of `places` from byte `from` on.
fn next_place(places: &[usize], from: usize) -> Option<usize> {
    places.get(places.partition_point(|p| *p < from)).copied()
}

/// Whether `s` ends in a percent escape or a JSON unicode escape, whose last digit belongs to
/// the escape and so does not run into a number that follows it.
pub(crate) fn ends_with_escape(s: &str) -> bool {
    let b = s.as_bytes();
    let escape = |lead: &[u8], hex: usize| {
        b.len() >= lead.len() + hex && {
            let (head, digits) = b[b.len() - lead.len() - hex..].split_at(lead.len());
            head == lead && digits.iter().all(u8::is_ascii_hexdigit)
        }
    };
    escape(b"%", 2) || escape(b"\\u", 4)
}

/// Whether `value` is long enough to mask; a shorter one would rewrite unrelated text.
#[must_use]
pub fn maskable(value: &str) -> bool {
    value.chars().count() >= MIN_CHARS
}

/// One value to remove.
#[derive(Clone)]
struct Secret {
    chars: Vec<char>,
    mask: String,
    digits: bool,
}

impl Secret {
    /// Where the longest spelling of the value that starts at byte `start` of the text ends, where
    /// `first` are the text's readings at `start`.
    fn end_at(
        &self,
        start: usize,
        first: &[(char, usize)],
        gaps: &mut Gaps,
    ) -> Result<Option<Reached>, OutOfTime> {
        let text = gaps.text;
        // The places the spelling so far can end, since one spelling may begin another
        // (`&` and `&amp;`).
        let mut ends: Vec<Reached> = first
            .iter()
            .filter(|(c, _)| *c == self.chars[0])
            .map(|&(_, at)| Reached {
                at,
                cdata: Cdata::default(),
            })
            .collect();
        let mut next = Vec::new();
        let mut read = Vec::new();
        for want in &self.chars[1..] {
            next.clear();
            for &end in &ends {
                gaps.clock.step()?;
                let after_row = gaps.row(end.at)?.map(|row| Reached {
                    at: row.at,
                    cdata: end.cdata.then(row.cdata),
                });
                for from in std::iter::once(end).chain(after_row) {
                    readings(text, from.at, &mut gaps.zeros, &mut read);
                    next.extend(
                        read.iter()
                            .filter(|(c, _)| c == want)
                            .map(|&(_, at)| Reached { at, ..from }),
                    );
                }
            }
            next.sort_unstable_by_key(|end| end.at);
            next.dedup_by_key(|end| end.at);
            if next.is_empty() {
                return Ok(None);
            }
            std::mem::swap(&mut ends, &mut next);
        }
        let Some(&end) = ends.last() else {
            return Ok(None);
        };
        let digit = |c: char| c.is_ascii_digit();
        let before = &text[..start];
        let inside_number = (before.ends_with(digit) && !ends_with_escape(before))
            || text[end.at..].starts_with(digit);
        Ok((!(self.digits && inside_number)).then_some(end))
    }
}

/// The secrets to remove from text.
#[derive(Clone, Default)]
pub struct Masker {
    /// By first character, so a place in the text costs only the secrets that can start there.
    secrets: HashMap<char, Vec<Secret>>,
    /// The values in `secrets`, so a duplicate costs no walk over them.
    values: HashSet<String>,
}

// Not derived: a derived `Debug` would print the secrets.
impl std::fmt::Debug for Masker {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Masker")
            .field("secrets", &self.values.len())
            .finish_non_exhaustive()
    }
}

impl Masker {
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Masks `value` in every spelling. A digit-only value becomes the same number of nines,
    /// so a JSON number stays one, and matches only where no digit adjoins it; any other
    /// value becomes `***`. A value under four characters is ignored.
    pub fn add(&mut self, value: &str) {
        if !maskable(value) || !self.values.insert(value.to_owned()) {
            return;
        }
        let digits = value.chars().all(|c| c.is_ascii_digit());
        let chars: Vec<char> = value.chars().collect();
        self.secrets.entry(chars[0]).or_default().push(Secret {
            chars,
            mask: if digits {
                "9".repeat(value.len())
            } else {
                "***".into()
            },
            digits,
        });
    }

    /// How many values it holds, which grows with every new one.
    #[must_use]
    pub fn value_count(&self) -> usize {
        self.values.len()
    }

    /// Whether `value` itself was added.
    #[must_use]
    pub fn holds(&self, value: &str) -> bool {
        self.values.contains(value)
    }

    /// Masks the user, the password and the Base64 of a Basic header made from them.
    pub fn add_basic(&mut self, user: &str, password: &str) {
        self.add(user);
        self.add(password);
        self.add(&STANDARD.encode(format!("{user}:{password}")));
    }

    /// What each value becomes when it is sent as UTF-8 or Latin-1 and read as one of `read_as` or
    /// byte for character, where that differs from the value and is long enough to mask. A form of
    /// nothing but U+FFFD is left out: any broken text reads like that.
    #[must_use]
    pub fn misread_forms(&self, read_as: &[&'static Encoding]) -> Vec<String> {
        let mut forms = Vec::new();
        for value in self.values.iter().filter(|v| !v.is_ascii()) {
            for sender in [UTF_8, WINDOWS_1252] {
                let (bytes, _, unwritable) = sender.encode(value);
                if unwritable {
                    continue;
                }
                let read = read_as
                    .iter()
                    .map(|reader| reader.decode_without_bom_handling(&bytes).0);
                // `WINDOWS_1252` reads 0x80 to 0x9F as other characters than a server that makes each
                // byte one character.
                for form in read.chain([decode_latin1(&bytes)]) {
                    if form != value.as_str()
                        && maskable(&form)
                        && form.chars().any(|c| c != char::REPLACEMENT_CHARACTER)
                    {
                        forms.push(form.into_owned());
                    }
                }
            }
        }
        forms
    }

    /// A copy that also masks the `misread_forms`.
    #[must_use]
    pub fn with_misread(&self, read_as: &[&'static Encoding]) -> Self {
        let mut masker = self.clone();
        for form in self.misread_forms(read_as) {
            masker.add(&form);
        }
        masker
    }

    /// The added values that stand in `text` in any spelling, also one inside another, in one pass.
    /// `None` once `until` passes.
    pub(crate) fn into_found(mut self, text: &str, until: Instant) -> Option<Vec<String>> {
        let mut found = Vec::new();
        if self.secrets.is_empty() {
            return Some(found);
        }
        let mut gaps = Gaps::new(text, Some(until)).ok()?;
        let mut first = Vec::new();
        for (at, _) in text.char_indices() {
            gaps.clock.step().ok()?;
            readings(text, at, &mut gaps.zeros, &mut first);
            for (c, _) in &first {
                let Some(secrets) = self.secrets.get_mut(c) else {
                    continue;
                };
                let mut i = 0;
                while let Some(secret) = secrets.get(i) {
                    if secret.end_at(at, &first, &mut gaps).ok()?.is_some() {
                        // Once found, a value is not looked for again.
                        found.push(secrets.swap_remove(i).chars.iter().collect());
                    } else {
                        i += 1;
                    }
                }
            }
        }
        Some(found)
    }

    /// `text` with every added value replaced; where two start at one place, the longer wins.
    #[must_use]
    pub fn apply(&self, text: &str) -> String {
        self.walk(text, None).unwrap_or_default()
    }

    /// `apply`, giving up with `None` once `until` passes, so masking leaves no thread running.
    pub(crate) fn apply_until(&self, text: &str, until: Instant) -> Option<String> {
        self.walk(text, Some(until)).ok()
    }

    fn walk(&self, text: &str, until: Option<Instant>) -> Result<String, OutOfTime> {
        let mut out = String::with_capacity(text.len());
        let mut i = 0;
        let mut gaps = Gaps::new(text, until)?;
        let mut first = Vec::new();
        while let Some(c) = text[i..].chars().next() {
            gaps.clock.step()?;
            readings(text, i, &mut gaps.zeros, &mut first);
            let mut longest: Option<(Reached, &str)> = None;
            for secret in first
                .iter()
                .filter_map(|(c, _)| self.secrets.get(c))
                .flatten()
            {
                if let Some(end) = secret.end_at(i, &first, &mut gaps)?
                    && longest.is_none_or(|(so_far, _)| so_far.at <= end.at)
                {
                    longest = Some((end, &secret.mask));
                }
            }
            if let Some((end, mask)) = longest {
                out.push_str(mask);
                // The marks skipped inside the match, so the CDATA sections around it stay paired.
                if end.cdata.first == Some(CDATA_CLOSE) {
                    out.push_str(CDATA_CLOSE);
                }
                if end.cdata.last == Some(CDATA_OPEN) {
                    out.push_str(CDATA_OPEN);
                }
                i = end.at;
            } else {
                out.push(c);
                i += c.len_utf8();
            }
        }
        Ok(out)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const SECRET: &str = "p&<\"x";

    fn masked(values: &[&str], text: &str) -> String {
        let mut m = Masker::new();
        for v in values {
            m.add(v);
        }
        m.apply(text)
    }

    fn masked_until(values: &[&str], text: &str, until: Instant) -> Option<String> {
        let mut m = Masker::new();
        for v in values {
            m.add(v);
        }
        m.apply_until(text, until)
    }

    #[test]
    fn escapes_and_masks_each_form() {
        let forms = [
            SECRET.to_string(),
            escape(SECRET, Place::Xml),
            escape(SECRET, Place::Json),
            escape(SECRET, Place::Url),
            // An XML text node that escapes `&` and `<` but leaves the quote.
            "p&amp;&lt;\"x".to_string(),
        ];
        for form in forms {
            assert_eq!(
                masked(&[SECRET], &format!("a {form} b")),
                "a *** b",
                "{form}"
            );
        }
    }

    #[test]
    fn holds_knows_only_what_was_added() {
        let mut m = Masker::new();
        m.add("abcd");
        m.add("abcd");
        m.add("abc");
        assert!(m.holds("abcd"));
        assert!(!m.holds("abc") && !m.holds("abcde"));
        assert_eq!(m.values.len(), 1);
    }

    #[test]
    fn plus_is_a_spelling_of_a_space() {
        assert_eq!(masked(&["two words"], "q=two+words&x=1"), "q=***&x=1");
        // Only a space: a literal `+` in a value stays itself and its percent form.
        assert_eq!(masked(&["a+bc"], "a bc"), "a bc");
    }

    #[test]
    fn numeric_entities_and_unicode_escapes_are_masked() {
        for form in ["p&#38;x1", "p&#x26;x1", "p\\u0026x1"] {
            assert_eq!(masked(&["p&x1"], form), "***", "{form}");
        }
        // Python's JSON writes every non-ASCII character as an escape, an emoji as a surrogate pair.
        assert_eq!(masked(&["pé😀x1"], "p\\u00e9\\ud83d\\ude00x1"), "***");
    }

    #[test]
    fn ordinary_characters_are_masked_in_every_encoding() {
        for form in [
            "a%7Eb%27cd",
            "a%7eb'cd",
            "%61~b'cd",
            "a~b&#039;cd",
            "a~b&#0000039;cd",
            "a~b&#x0027;cd",
            "a~b&#X27;cd",
            "\\u0061~b'cd",
        ] {
            assert_eq!(masked(&["a~b'cd"], &format!("<{form}>")), "<***>", "{form}");
        }
        assert_eq!(masked(&["1234"], "x%31%32%33%34y"), "x9999y");
        for form in ["caf%C3%A9-key", "caf%E9-key", "caf%e9-key"] {
            assert_eq!(masked(&["café-key"], form), "***", "{form}");
        }
    }

    #[test]
    fn a_value_split_by_markup_is_masked() {
        for (text, want) in [
            ("<t>1234<!--x-->abcd</t>", "<t>***</t>"),
            ("<t>12<!--x--><!--y-->34abcd</t>", "<t>***</t>"),
            ("<t>1234<?p q?>abcd</t>", "<t>***</t>"),
            ("<t><![CDATA[1234abcd]]></t>", "<t><![CDATA[***]]></t>"),
            ("<t>1234<![CDATA[abcd]]></t>", "<t>***<![CDATA[]]></t>"),
            ("<t><![CDATA[1234]]>abcd</t>", "<t><![CDATA[***]]></t>"),
            ("<t>12<![CDATA[34]]>abcd</t>", "<t>***</t>"),
            (
                "<t><![CDATA[12]]>34<![CDATA[abcd]]></t>",
                "<t><![CDATA[***]]><![CDATA[]]></t>",
            ),
            ("<t>1234<!-- ]]> -->abcd</t>", "<t>***</t>"),
            // An XML document in a CDATA section, and an opening mark that is only text.
            (
                "<![CDATA[<t>1234<!--x-->abcd</t>]]>",
                "<![CDATA[<t>***</t>]]>",
            ),
            (
                "<![CDATA[<t>1234<?p q?>abcd</t>]]>",
                "<![CDATA[<t>***</t>]]>",
            ),
            (
                "<a t='<![CDATA['>1234<!--x-->abcd<b><![CDATA[y]]></b></a>",
                "<a t='<![CDATA['>***<b><![CDATA[y]]></b></a>",
            ),
            (
                r#"{"a":"<![CDATA[","b":"1234<!--x-->abcd","c":"]]>"}"#,
                r#"{"a":"<![CDATA[","b":"***","c":"]]>"}"#,
            ),
        ] {
            assert_eq!(masked(&["1234abcd"], text), want, "{text}");
        }
        assert_eq!(
            masked(&["12345678"], "<t>1234<!--x-->5678</t>"),
            "<t>99999999</t>"
        );
    }

    #[test]
    fn hostile_markup_does_not_slow_masking() {
        let open = "a<!--".repeat(200_000);
        let row = format!("{open}-->{}", "<!---->".repeat(200_000));
        // The end of the first marks is found, the end of the last one never.
        let lost = |open: &str, close: &str| {
            let tail = "x".repeat(1_000_000);
            format!("{}{close}b{open}{tail}", format!("a{open}").repeat(100_000))
        };
        let mixed = format!("{}-->b<?", "a<!--a<?".repeat(100_000));
        for text in [open, row, lost("<!--", "-->"), lost("<?", "?>"), mixed] {
            let until = Instant::now() + std::time::Duration::from_secs(10);
            assert_eq!(
                masked_until(&["abcd"], &text, until).as_deref(),
                Some(text.as_str())
            );
        }
    }

    #[test]
    fn long_entities_do_not_slow_masking() {
        let same = "a".repeat(400);
        let values: Vec<String> = (0..16).map(|i| format!("{same}{i:03}")).collect();
        let values: Vec<&str> = values.iter().map(String::as_str).collect();
        let zeros = "0".repeat(1_000_000);
        for text in [
            format!("{same}&#{zeros}"),
            format!("{}&#{zeros}97;&#x{zeros}61;b", "a".repeat(398)),
        ] {
            let until = Instant::now() + std::time::Duration::from_secs(10);
            assert!(masked_until(&values, &text, until).is_some_and(|out| out == text));
        }
        assert_eq!(masked(&["abcd"], &format!("a&#{zeros}98;cd")), "***");
    }

    #[test]
    fn a_cdata_section_stays_whole() {
        for text in [
            "<r><t><![CDATA[1234<!--]]></t><!-- x -->abcd</r>",
            "<r><![CDATA[1234<?]]><b/><?p q?>abcd</r>",
            "<r><![CDATA[1234<![CDATA[abcd]]></r>",
        ] {
            assert_eq!(masked(&["1234abcd"], text), text);
        }
        // Not a section: it stands in a comment or an instruction, or never ends.
        for (text, want) in [
            (
                "<!-- <![CDATA[ -->1234<!--x-->abcd",
                "<!-- <![CDATA[ -->***",
            ),
            (
                "<!-- <![CDATA[ -->1234<!--x-->abcd<b>]]></b>",
                "<!-- <![CDATA[ -->***<b>]]></b>",
            ),
            (
                "<?p <![CDATA[ ?>1234<!--x-->abcd<b>]]></b>",
                "<?p <![CDATA[ ?>***<b>]]></b>",
            ),
            ("<![CDATA[1234<!--x-->abcd", "<![CDATA[***"),
        ] {
            assert_eq!(masked(&["1234abcd"], text), want, "{text}");
        }
    }

    #[test]
    fn basic_header_base64_is_masked() {
        let mut m = Masker::new();
        m.add_basic("u", "p4ss");
        assert_eq!(
            m.apply("Authorization: Basic dTpwNHNz"),
            "Authorization: Basic ***"
        );
    }

    #[test]
    fn digits_become_nines() {
        assert_eq!(masked(&["12345"], r#"{"a":12345}"#), r#"{"a":99999}"#);
    }

    #[test]
    fn digit_value_matches_on_digit_boundaries() {
        assert_eq!(masked(&["1234"], "912345"), "912345");
        assert_eq!(masked(&["1234"], "a1234b"), "a9999b");
    }

    #[test]
    fn digit_value_after_an_escape_is_masked() {
        for (text, want) in [
            ("%221234%22", "%229999%22"),
            ("%201234", "%209999"),
            ("\\u00221234", "\\u00229999"),
            ("912345", "912345"),
        ] {
            assert_eq!(masked(&["1234"], text), want, "{text}");
        }
    }

    #[test]
    fn other_values_become_stars() {
        assert_eq!(masked(&["secret"], "a secret b"), "a *** b");
    }

    #[test]
    fn apply_until_gives_up_once_the_time_has_passed() {
        let mut m = Masker::new();
        m.add("secret");
        let later = Instant::now() + std::time::Duration::from_secs(60);
        assert_eq!(
            m.apply_until("a secret b", later),
            Some("a *** b".to_string())
        );
        assert_eq!(m.apply_until("a secret b", Instant::now()), None);
    }

    #[test]
    fn one_long_comparison_stops_when_the_time_is_up() {
        // Every `\` reads as itself or as the start of `\\`, so the ends to follow grow with each one.
        let value = format!("{}Z", "\\".repeat(4_000));
        let text = "\\".repeat(12_000);
        let mut m = Masker::new();
        m.add(&value);
        let started = Instant::now();
        let limit = || Instant::now() + std::time::Duration::from_millis(100);
        assert_eq!(m.apply_until(&text, limit()), None);
        assert_eq!(m.into_found(&text, limit()), None);
        let took = started.elapsed();
        assert!(took < std::time::Duration::from_secs(5), "took {took:?}");
    }

    #[test]
    fn longest_first() {
        assert_eq!(masked(&["abcd", "abcdef"], "abcdef"), "***");
    }

    #[test]
    fn short_values_are_ignored() {
        assert_eq!(masked(&["abc"], "abc abc"), "abc abc");
    }

    #[test]
    fn escape_by_place() {
        assert_eq!(escape("&", Place::Xml), "&amp;");
        assert_eq!(escape("\"", Place::Json), "\\\"");
        assert_eq!(escape("&", Place::Url), "%26");
        assert_eq!(escape("&", Place::Form), "%26");
        assert_eq!(escape("&\"", Place::Other), "&\"");
    }
}
