//! Saves each exchange beside the `.http` file it came from.

use std::fs::OpenOptions;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};

use serde_json::json;

/// A longer run of base64 characters goes to a file of its own, such as a DPD label.
const MAX_BASE64_RUN: usize = 4096;

/// One request and its reply; all the text is already masked.
pub struct Exchange {
    pub method: String,
    pub url: String,
    pub request_headers: Vec<(String, String)>,
    pub request_body: Option<String>,
    pub status: u16,
    pub response_headers: Vec<(String, String)>,
    pub response_body: String,
}

/// Writes `http-replies/<file stem>/<request>/<timestamp>.json` and returns its path.
///
/// # Errors
///
/// Returns why the folder or a file cannot be written.
pub fn save(http_file: &Path, request: &str, exchange: &Exchange) -> Result<PathBuf, String> {
    let (Some(folder), Some(stem)) = (http_file.parent(), http_file.file_stem()) else {
        return Err(format!("{} is not a file", http_file.display()));
    };
    let dir = folder.join("http-replies").join(stem).join(request);
    std::fs::create_dir_all(&dir).map_err(|e| format!("cannot create {}: {e}", dir.display()))?;
    // No colon in the name: Windows refuses one.
    let stamp = jiff::Timestamp::now().strftime("%Y%m%dT%H%M%S%.3fZ");
    let path = create(&dir, &stamp.to_string())?;
    if let Err(why) = write(&path, exchange) {
        // Nothing else would know of them.
        let _ = delete_side_files(&path);
        let _ = std::fs::remove_file(&path);
        return Err(why);
    }
    Ok(path)
}

/// Writes `exchange` over the one that `save` put at `path`, its side files included.
///
/// # Errors
///
/// Returns the first thing that could not be deleted or written, after trying all the rest: the old
/// text may still stand there.
pub fn rewrite(path: &Path, exchange: &Exchange) -> Result<(), String> {
    // Deleted first, so a crash in between leaves less, not more.
    let deleted = delete_side_files(path);
    let written = write(path, exchange);
    deleted.and(written)
}

/// Deletes the side files of the exchange at `path`, going on after one that can't be deleted.
fn delete_side_files(path: &Path) -> Result<(), String> {
    let mut result = Ok(());
    for n in 1.. {
        let side = side_file(path, n);
        match std::fs::remove_file(&side) {
            Ok(()) => {}
            Err(e) if e.kind() == ErrorKind::NotFound => break,
            Err(e) => {
                result = result.and(Err(format!("cannot delete {}: {e}", side.display())));
                // A folder that can't be read fails for every number.
                if side.symlink_metadata().is_err() {
                    break;
                }
            }
        }
    }
    result
}

/// The `n`th side file of the exchange at `path`.
fn side_file(path: &Path, n: usize) -> PathBuf {
    path.with_extension(format!("body-{n}.b64"))
}

/// Writes the side files and the JSON of `exchange`. Returns the first error, after trying the rest.
fn write(path: &Path, exchange: &Exchange) -> Result<(), String> {
    let (body, sides_written) = side_files(&exchange.response_body, path);
    let saved = json!({
        "request": {
            "method": exchange.method,
            "url": exchange.url,
            "headers": exchange.request_headers,
            "body": exchange.request_body,
        },
        "response": {
            "status": exchange.status,
            "headers": exchange.response_headers,
            "body": body,
        },
    });
    let text = serde_json::to_vec_pretty(&saved).map_err(|e| format!("cannot encode: {e}"))?;
    let written =
        std::fs::write(path, text).map_err(|e| format!("cannot write {}: {e}", path.display()));
    sides_written.and(written)
}

/// Creates `<stamp>.json`, or the next of `<stamp>-2.json` and so on when the name is taken.
fn create(dir: &Path, stamp: &str) -> Result<PathBuf, String> {
    let mut n = 1;
    loop {
        let path = dir.join(if n == 1 {
            format!("{stamp}.json")
        } else {
            format!("{stamp}-{n}.json")
        });
        match OpenOptions::new().write(true).create_new(true).open(&path) {
            Ok(_) => return Ok(path),
            Err(e) if e.kind() == ErrorKind::AlreadyExists => n += 1,
            Err(e) => return Err(format!("cannot create {}: {e}", path.display())),
        }
    }
}

/// `body` with each long run of base64 characters written to its own file and replaced by that
/// file's name, also when that file can't be written; then with the first such error.
fn side_files(body: &str, path: &Path) -> (String, Result<(), String>) {
    let base64 = |c: char| c.is_ascii_alphanumeric() || "+/=".contains(c);
    let (mut out, mut rest, mut count) = (String::new(), body, 0);
    let mut result = Ok(());
    while let Some(start) = rest.find(base64) {
        let tail = &rest[start..];
        let (run, after) = tail.split_at(tail.find(|c| !base64(c)).unwrap_or(tail.len()));
        out.push_str(&rest[..start]);
        if run.len() > MAX_BASE64_RUN {
            count += 1;
            let side = side_file(path, count);
            result = result.and(
                std::fs::write(&side, run)
                    .map_err(|e| format!("cannot write {}: {e}", side.display())),
            );
            out.push_str(&side.file_name().unwrap_or_default().to_string_lossy());
        } else {
            out.push_str(run);
        }
        rest = after;
    }
    out.push_str(rest);
    (out, result)
}
