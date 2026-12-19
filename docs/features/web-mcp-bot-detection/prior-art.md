# Prior art: a CDP-driven search tool that is not treated as a bot

**Source check (2026-12-14, two independent checkers):** 48 confirmed, 0 not supported, 0 could not open; 9 inferences follow, 1 does not (relabelled below); 6 claims cited nothing (now marked [inferred]). The Crawl4AI quote was a paraphrase (fixed).

**Gaps:** ggfevans' DDG bot-detection note (404). Not opened: zendriver, undetected-chromedriver, Browser Use open-source docs (Cloud only), Turnstile scoring page, Chromium `navigator.webdriver` source, anything Bing-, Scholar- or Semantic Scholar-specific. agent-browser read from `main`, not 0.43.x. No first-party Google/DDG thresholds found; numbers are SearXNG defaults or vendor blogs.

## Approaches

### 1. Hide the automation (driver or browser patches)

Replace the controller or browser so CDP side effects and fingerprint gaps vanish.

- Who: [patchright](https://github.com/Kaliiiiiiiiii-Vinyzu/patchright) (no `Runtime.enable`, Console API off), [rebrowser-patches](https://github.com/rebrowser/rebrowser-patches), [nodriver](https://github.com/ultrafunkamsterdam/nodriver), [Camoucat](https://github.com/daijro/camoucat) (ex-Camoufox, spoofs a device), Crawl4AI [undetected mode](https://docs.crawl4ai.com/advanced/undetected-browser/).
- Costs: rebrowser calls its patches "fragile"; patchright loses the console; JS patches are themselves detectable (rebrowser: the stealth plugin turns `nativeTampering` red). [source]
- Bad fit: all of it hides CDP or spoofs. [inferred] The one borderline idea, skipping `Runtime.enable`, buys little: agent-browser calls it per session ([browser.rs](https://raw.githubusercontent.com/vercel-labs/agent-browser/main/cli/src/native/browser.rs), `prepare_domains`), and the classic probe stopped working in Chrome 138. [source: [vendor blog](https://proxyhat.com/blog/how-sites-detect-cdp-automation)]

### 2. Be a long-lived real browser user (persistent profile, headed)

One stock browser, one profile on disk, a human solves challenges once.

- Who: Crawl4AI [Managed Browsers](https://docs.crawl4ai.com/advanced/identity-based-crawling/) ("Once you log in or solve CAPTCHAs in your chosen data directory, you can re-run crawls without repeating those steps"), Playwright MCP [persistent default](https://playwright.dev/mcp/configuration/user-profile), [chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp).
- Good at: no patching [inferred]; keeps consent and bot-score cookies (Cloudflare's `__cf_bm` smooths "a single user's request pattern"). [source: [CF engines](https://developers.cloudflare.com/bots/concepts/bot-detection-engines/)]
- Costs: one browser per profile (Playwright MCP locks it); Chrome 136+ ignores `--remote-debugging-port` on the default profile and points automation at Chrome for Testing. [source: [Chrome blog](https://developer.chrome.com/blog/remote-debugging-port)] No help for IP or rate. [inferred]
- Bad fit: headed mode does not hide CDP [source: [Scrapfly blog](https://scrapfly.io/blog/posts/chrome-cdp-stealth-browser-automation-detection-explained)]. Open-source Chromium lacks H.264/AAC, a tell [source: proxyhat blog]; CfT/Helium may be flagged where branded Chrome is not [inferred]. Closest to your design. [inferred]

### 3. Pace, classify, suspend

Detect blocks by page structure, suspend the engine by block class, slow down on errors.

- SearXNG [suspended_times](https://docs.searxng.org/admin/settings/settings_search.html): CAPTCHA 24 h, 429 1 h, Google reCAPTCHA 7 d, Cloudflare CAPTCHA 15 d; error ban 5 to 120 s. Block markers: [Google](https://raw.githubusercontent.com/searxng/searxng/master/searx/engines/google.py) (`/sorry` host or path, 302, tiny body), [DDG](https://raw.githubusercontent.com/searxng/searxng/master/searx/engines/duckduckgo.py) (`form#challenge-form`).
- Scrapy [AutoThrottle](https://docs.scrapy.org/en/latest/topics/autothrottle.html): delay = latency/N, start 5 s, cap 60 s, non-200 replies can only raise it.
- Crawl4AI [fallback](https://docs.crawl4ai.com/advanced/anti-bot-and-fallback/): structural challenge markers, then retry and escalate.
- Bad fit: SearXNG's HTTP transport spoofs (`impersonate` in [online.py](https://raw.githubusercontent.com/searxng/searxng/master/searx/search/processors/online.py), Samsung UA in google.py). Take the scheduler, not the transport. [inferred]

### 4. Rent it

[Browser Use Cloud](https://docs.browser-use.com/cloud/browser/captcha-handling): stealth, proxies, solver. Bad fit for the same reason. [inferred] On a challenge it advises: wait about 10 s, do not refresh.

## Signals

| Signal                | Evidence                                                                                                                                                                                                                                                                                                        |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Runtime.enable`      | Low. Classic probe dead since Chrome 138; residual probes also fire for real DevTools users. [source: proxyhat blog]                                                                                                                                                                                            |
| `navigator.webdriver` | Solved by your flag; patchright and rebrowser add the same one. [source]                                                                                                                                                                                                                                        |
| Rate, burst           | A site operator's limiter (SearXNG, not Google) defaults to 15 per 20 s, 150 per 10 min per IP ([botdetection](https://docs.searxng.org/src/searx.botdetection.html)). Brave: past 9 pages "most likely flagged" ([brave.py](https://raw.githubusercontent.com/searxng/searxng/master/searx/engines/brave.py)). |
| Parallel engines      | No source. Each engine sees only its own traffic. [inferred]                                                                                                                                                                                                                                                    |
| Result-URL loads      | DDG: page 2 without `vqd` "is a clear indication of a bot"; blocks are per IP, with no session. [source: duckduckgo.py]                                                                                                                                                                                         |
| No mouse input        | DataDome lists mouse and browsing-graph behaviour ([article](https://datadome.co/threat-research/how-new-headless-chrome-the-cdp-signal-are-impacting-bot-detection/)); rebrowser says patches do not cover timing or mouse. [source]                                                                           |
| Profile age           | No measurement found; DDG sets no cookies (SearXNG comment).                                                                                                                                                                                                                                                    |
| IP                    | Google names shared networks, VPNs, malware (help page); DDG challenges datacenter IPs, cause unconfirmed ([oh-my-pi #3863](https://github.com/can1357/oh-my-pi/issues/3863)). Pacing cannot fix it. [inferred]                                                                                                 |
| TLS/HTTP client       | Cloudflare profiles JA3/JA4 ([docs](https://developers.cloudflare.com/bots/additional-configurations/ja3-ja4-fingerprint/)), naming no rustls. Sending protected hosts through the browser avoids it. [inferred]                                                                                                |
| Client hints          | A UA override needs `userAgentMetadata` for hints to be sent; without it they can disagree [inferred] ([CDP](https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setUserAgentOverride)); you override nothing.                                                                             |

## Docs that constrain the design

- [Runtime.enable](https://chromedevtools.github.io/devtools-protocol/tot/Runtime/#method-enable) reports execution contexts; `getExceptionDetails` stack traces need it on.
- [Emulation.setAutomationOverride](https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setAutomationOverride) (experimental) "allows overriding the automation flag"; which flag is unstated (the page names none; AutomationControlled is a guess, not a finding).
- Google's [terms](https://policies.google.com/terms?hl=en-US) bar automated access that violates robots.txt, which [disallows](https://www.google.com/robots.txt) `/search` and `/scholar`; the [help page](https://support.google.com/websearch/answer/86640) counts "search scrapers" as automated. [source] Some Google flagging is by design; back off. [inferred]
- Cloudflare [challenges](https://developers.cloudflare.com/cloudflare-challenges/concepts/how-challenges-work/) do not support extensions that modify the UA or Web APIs. [source]

## Pitfalls

- DDG's challenge arrives as HTTP 200 or 202 with `anomaly-modal`, not 403/503 ([trawl #119](https://github.com/germondai/trawl/issues/119), oh-my-pi #3863). A 403/503-only fallback misses it; match the body marker. [inferred]
- SearXNG suspends DDG for 0 s on its challenge ("ddg does not block the IP"); your flat 30 min rest differs. [source: duckduckgo.py]
- Plain HTTP to Google is eroding: [#6359](https://github.com/searxng/searxng/issues/6359) tracks UA hacks failing.
