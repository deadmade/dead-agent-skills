//! One JSON/text API request: host limits, a deadline per attempt, one retry and checked redirects.

use std::time::Duration;

use reqwest::header::LOCATION;
use url::Url;

use crate::Ctx;
use crate::archive::is_private;
use crate::fetch::{read_capped, retry_after};

const MAX_RETRY_WAIT: Duration = Duration::from_secs(10);
const MAX_BODY: usize = 20 * 1024 * 1024;
const MAX_HOPS: usize = 3;

pub struct Answer {
    pub status: u16,
    pub body: String,
}

/// One request and its redirect hops; each hop waits for its own slot, then runs against `deadline`.
/// Returns the final answer and how long its `Retry-After` asks to wait.
async fn once(ctx: &Ctx, url: &Url, deadline: Duration) -> Result<(Answer, Duration), String> {
    let mut url = url.clone();
    for hop in 0..=MAX_HOPS {
        let _slot = ctx.limits.acquire(&url).await;
        let run = async {
            let resp = ctx
                .http_public
                .get(url.clone())
                .send()
                .await
                .map_err(|e| e.without_url().to_string())?;
            let status = resp.status().as_u16();
            let wait = retry_after(resp.headers()).min(MAX_RETRY_WAIT);
            let next = matches!(status, 301 | 302 | 303 | 307 | 308)
                .then(|| {
                    resp.headers()
                        .get(LOCATION)?
                        .to_str()
                        .ok()
                        .map(str::to_owned)
                })
                .flatten();
            let body = read_capped(resp, MAX_BODY)
                .await
                .map_err(|e| e.to_string())?
                .ok_or("body over 20 MB")?;
            Ok::<_, String>((status, wait, next, body))
        };
        let (status, wait, next, body) = tokio::time::timeout(deadline, run)
            .await
            .map_err(|_| format!("no answer within {} s", deadline.as_secs_f32()))??;
        let Some(loc) = next else {
            let body = String::from_utf8_lossy(&body).into_owned();
            return Ok((Answer { status, body }, wait));
        };
        if hop == MAX_HOPS {
            return Err("too many redirects".into());
        }
        let to = url.join(&loc).map_err(|e| e.to_string())?;
        if is_private(&to) {
            return Err(format!("redirect to a private address ({to})"));
        }
        url = to;
    }
    unreachable!("the last hop returns")
}

/// GET through the host limits. A 429 or 5xx is retried once after `Retry-After`,
/// and the second answer is returned whatever its status; `Err` is for failures with no answer.
pub(crate) async fn send(ctx: &Ctx, url: &Url, deadline: Duration) -> Result<Answer, String> {
    let (first, wait) = once(ctx, url, deadline).await?;
    if first.status != 429 && first.status < 500 {
        return Ok(first);
    }
    tokio::time::sleep(wait).await;
    Ok(once(ctx, url, deadline).await?.0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::fetch::tests::{reply, stub, test_ctx};

    const D: Duration = Duration::from_secs(5);

    #[tokio::test(flavor = "multi_thread")]
    async fn refuses_private_redirect() {
        let r = reply("302 Found", "Location: http://10.0.0.1/\r\n", "");
        let (url, _) = stub(vec![r], Duration::ZERO);
        let err = send(&test_ctx(), &url, D).await.err().expect("error");
        assert!(err.contains("private"), "{err}");
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn retries_one_5xx() {
        let r = vec![
            reply("502 Bad Gateway", "Retry-After: 0\r\n", ""),
            reply("200 OK", "", "ok"),
        ];
        let (url, seen) = stub(r, Duration::ZERO);
        let got = send(&test_ctx(), &url, D).await.unwrap();
        assert_eq!((got.status, got.body.as_str()), (200, "ok"));
        assert_eq!(seen.lock().unwrap().len(), 2);
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn second_5xx_is_returned() {
        let r = reply("502 Bad Gateway", "Retry-After: 0\r\n", "");
        let (url, seen) = stub(vec![r], Duration::ZERO);
        let got = send(&test_ctx(), &url, D).await.unwrap();
        assert_eq!(got.status, 502);
        assert_eq!(seen.lock().unwrap().len(), 2);
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn deadline_starts_after_the_slot() {
        let (url, _) = stub(vec![reply("200 OK", "", "ok")], Duration::from_millis(50));
        let ctx = test_ctx();
        let mut held = Vec::new();
        for _ in 0..4 {
            held.push(ctx.limits.acquire(&url).await);
        }
        tokio::spawn(async move {
            tokio::time::sleep(Duration::from_millis(300)).await;
            drop(held);
        });
        let got = send(&ctx, &url, Duration::from_millis(200)).await.unwrap();
        assert_eq!(got.status, 200);
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn oversize_body_is_an_error() {
        let head = format!(
            "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
            MAX_BODY + 1
        );
        let (url, _) = stub(vec![head], Duration::ZERO);
        let err = send(&test_ctx(), &url, D).await.err().expect("error");
        assert_eq!(err, "body over 20 MB");
    }
}
