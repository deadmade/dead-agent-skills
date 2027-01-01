//! `run::run` through the library, against a fake carrier on loopback.

mod common;

use std::collections::BTreeMap;
use std::path::PathBuf;
use std::sync::{Arc, Barrier, OnceLock};
use std::time::{Duration, Instant};

use base64::Engine as _;
use base64::engine::general_purpose::STANDARD;
use common::{Carrier, Seen, closed_port, ok, reply, reply_bytes, rig, rig_with, submit};
use encoding_rs::WINDOWS_1252;
use encoding_rs::mem::decode_latin1;
use http_runner::mask::{Place, escape};
use http_runner::store::Store;

const CALL_AGAIN: &str = "call `run` again";
const LOCAL: common::Confirmed = &[("localhost", &[]), ("127.0.0.1", &[])];

fn says(result: &str, want: &str) {
    assert!(result.contains(want), "no `{want}` in: {result}");
}

fn never(result: &str, gone: &str) {
    assert!(!result.contains(gone), "`{gone}` in: {result}");
}

fn absent_from_saved(rig: &common::Rig, gone: &str) {
    for (path, text) in rig.saved() {
        assert!(!text.contains(gone), "`{gone}` in {}", path.display());
    }
}

const CHAIN: &str = "\
# @name a
GET http://localhost:PORT/a

###
# @name b
GET http://localhost:PORT/b?v={{a.response.body.$.v}}

###
# @name c
GET http://localhost:PORT/c?v={{b.response.body.$.v}}
";

#[tokio::test]
async fn chain_runs_in_order_and_every_time() {
    let rig = rig("chain", LOCAL, |_| ok(r#"{"v":"seen"}"#));
    let file = rig.file(CHAIN);
    for _ in 0..2 {
        says(&rig.run(&file, "c").await, "200 OK");
    }
    assert_eq!(
        rig.carrier.paths(),
        [
            "/a",
            "/b?v=seen",
            "/c?v=seen",
            "/a",
            "/b?v=seen",
            "/c?v=seen"
        ]
    );
}

#[tokio::test]
async fn cycle_is_an_error() {
    let rig = rig("cycle", LOCAL, |_| ok(""));
    let file = rig.file(
        "# @name a\nGET http://localhost:PORT/{{b.response.body.$.v}}\n\n###\n# @name b\nGET http://localhost:PORT/{{a.response.body.$.v}}\n",
    );
    let result = rig.run(&file, "a").await;
    says(&result, "cycle");
    says(&result, "`a`");
    assert_eq!(rig.carrier.connections(), 0);
}

#[tokio::test]
async fn unknown_request_is_an_error() {
    let rig = rig("unknown", LOCAL, |_| ok(""));
    let file = rig.file(
        "# @name a\nGET http://localhost:PORT/{{gone.response.body.$.v}}\n\n###\n# @name b\nGET http://localhost:PORT/b\n",
    );
    let result = rig.run(&file, "nope").await;
    says(&result, "`nope`");
    says(&result, "a, b");
    let result = rig.run(&file, "a").await;
    says(&result, "`gone`");
    says(&result, "line 2");
    assert_eq!(rig.carrier.connections(), 0);
}

#[tokio::test]
async fn parse_error_names_the_line() {
    let rig = rig("parse", LOCAL, |_| ok(""));
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\nX: {{$prompt x}}\n");
    let result = rig.run(&file, "a").await;
    says(&result, "line 3");
    says(&result, "{{$prompt x}}");
}

#[tokio::test]
async fn http_only_for_loopback() {
    let rig = rig("plain", LOCAL, |_| ok("answer"));
    let file = rig.file(
        "# @name out\nGET http://a.example/x\n\n###\n# @name one\nGET http://localhost:PORT/x\n\n###\n# @name two\nGET http://127.0.0.1:PORT/x\n",
    );
    let refused = rig.run(&file, "out").await;
    says(&refused, "line 2");
    says(&refused, "https");
    assert_eq!(rig.carrier.connections(), 0);
    for name in ["one", "two"] {
        says(&rig.run(&file, name).await, "answer");
    }
    assert_eq!(rig.carrier.seen().len(), 2);
}

#[tokio::test]
async fn no_redirect_followed() {
    let rig = rig("redirect", LOCAL, |_| {
        reply("302 Found", &[("Location", "/elsewhere")], "")
    });
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\n");
    let result = rig.run(&file, "a").await;
    says(&result, "302 Found");
    says(&result, "/elsewhere");
    assert_eq!(rig.carrier.paths(), ["/a"]);
}

const FAULT: &str = "<soap:Envelope xmlns:soap=\"http://schemas.xmlsoap.org/soap/envelope/\"><soap:Body><soap:Fault><faultcode>soap:Client</faultcode><faultstring>depot unknown</faultstring></soap:Fault></soap:Body></soap:Envelope>";

#[tokio::test]
async fn http_error_and_soap_fault_are_results() {
    let rig = rig("errors", LOCAL, |s: &Seen| {
        if s.path == "/gone" {
            reply("404 Not Found", &[], "no such order")
        } else {
            reply("500 Internal Server Error", &[], FAULT)
        }
    });
    let file = rig.file(
        "# @name gone\nGET http://localhost:PORT/gone\n\n###\n# @name fault\nPOST http://localhost:PORT/soap\n",
    );
    let result = rig.run(&file, "gone").await;
    says(&result, "404 Not Found");
    says(&result, "no such order");
    let result = rig.run(&file, "fault").await;
    says(&result, "500 Internal Server Error");
    says(&result, "depot unknown");
    assert_eq!(rig.saved_for("fault").len(), 1);
}

#[tokio::test]
async fn unconfirmed_host_is_not_sent() {
    let rig = rig_with("unconfirmed", &["--fail"], &[], |_| ok(""));
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\n");
    rig.run(&file, "a").await;
    rig.address(1).await;
    assert_eq!(rig.carrier.connections(), 0);
}

#[tokio::test]
async fn host_without_secrets_needs_confirming() {
    let rig = rig("confirming", &[], |_| ok("answer"));
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\n");
    let running = rig.start(&file, "a", false);
    let page = rig.address(1).await;
    assert_eq!(rig.carrier.connections(), 0);
    submit(&page, &[]);
    says(&running.await.unwrap(), "answer");
    assert!(rig.store.is_confirmed(&rig.login_key("localhost")).unwrap());
}

#[tokio::test]
async fn no_browser_tells_agent_to_ask_the_user() {
    let rig = rig_with("nobrowser", &["--fail"], &[], |_| ok(""));
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\n");
    let result = rig.run(&file, "a").await;
    says(&result, "ask the user");
    says(&result, "localhost");
    let page = rig.address(1).await;
    never(&result, &page);
    never(&result, url::Url::parse(&page).unwrap().path());
}

const KEYED: &str = "# @name a\nGET http://localhost:PORT/a\nX-Key: {{$dotenv KEY}}\n";

#[tokio::test]
async fn retype_login_reopens_before_sending() {
    let rig = rig(
        "retype",
        &[("localhost", &[("KEY", "old-key-value")])],
        |_| ok("answer"),
    );
    let file = rig.file(KEYED);
    let running = rig.start(&file, "a", true);
    let page = rig.address(1).await;
    assert_eq!(rig.carrier.connections(), 0);
    let field = format!("{}/KEY", rig.login_key("localhost"));
    submit(&page, &[(&field, "new-key-value")]);
    says(&running.await.unwrap(), "answer");
    assert_eq!(rig.carrier.seen()[0].header("x-key"), Some("new-key-value"));
}

#[tokio::test]
async fn retype_retried_while_the_page_is_open_sends_nothing() {
    let rig = rig(
        "retype-open",
        &[("localhost", &[("KEY", "old-key-value")])],
        |_| ok("answer"),
    )
    .deadline(Duration::from_millis(300));
    let file = rig.file(KEYED);
    let first = rig.start(&file, "a", true).await.unwrap();
    says(&first, "Keep `retype_login` on");
    says(&first, CALL_AGAIN);
    let page = rig.address(1).await;
    let second = rig.start(&file, "a", true).await.unwrap();
    says(&second, "Keep `retype_login` on");
    assert_eq!(rig.carrier.connections(), 0);
    // A retry that had replaced the page would leave this address answering 404.
    let field = format!("{}/KEY", rig.login_key("localhost"));
    submit(&page, &[(&field, "new-key-value")]);
}

#[tokio::test]
async fn replaced_page_sends_nothing() {
    let rig = rig("replaced", &[], |_| ok("answer"));
    let file = rig.file(
        "# @name a\nGET http://localhost:PORT/a\nX-Key: {{$dotenv KEY}}\n\n###\n# @name b\nGET http://127.0.0.1:PORT/b\nX-Key: {{$dotenv KEY}}\n",
    );
    let first = rig.start(&file, "a", false);
    rig.address(1).await;
    let second = rig.start(&file, "b", false);
    let page = rig.address(2).await;
    let field = format!("{}/KEY", rig.login_key("127.0.0.1"));
    submit(&page, &[(&field, "second-value")]);
    let replaced = first.await.unwrap();
    says(&replaced, "replaced");
    says(&replaced, CALL_AGAIN);
    says(&second.await.unwrap(), "answer");
    assert_eq!(rig.carrier.paths(), ["/b"]);
}

const DPD_FILE: &str = r#"# @name login
POST http://localhost:PORT/login
Content-Type: text/xml; charset=utf-8

<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><getAuth><delisId>{{$dotenv DPD_USER}}</delisId><password>{{$dotenv DPD_PASSWORD}}</password></getAuth></soap:Body></soap:Envelope>

###
# @name ship
POST http://localhost:PORT/ship
Content-Type: text/xml; charset=utf-8

<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Header><authentication><delisId>{{$dotenv DPD_USER}}</delisId><authToken>{{login.response.body.//authToken}}</authToken></authentication></soap:Header><soap:Body><storeOrders/></soap:Body></soap:Envelope>
"#;
const DPD_LOGIN: &str = "<soap:Envelope xmlns:soap=\"http://schemas.xmlsoap.org/soap/envelope/\"><soap:Body><ns2:getAuthResponse xmlns:ns2=\"http://dpd.com/common/service/types/LoginService/2.0\"><return><delisId>sandbox</delisId><customerUid>sandbox</customerUid><authToken>dpd-tok-3141</authToken><depot>0163</depot></return></ns2:getAuthResponse></soap:Body></soap:Envelope>";
const DPD_ORDER: &str = "<soap:Envelope xmlns:soap=\"http://schemas.xmlsoap.org/soap/envelope/\"><soap:Body><ns2:storeOrdersResponse xmlns:ns2=\"http://dpd.com/common/service/types/ShipmentService/4.4\"><orderResult><shipmentResponses><mpsId>MPS0163</mpsId></shipmentResponses></orderResult></ns2:storeOrdersResponse></soap:Body></soap:Envelope>";

fn dpd(s: &Seen) -> String {
    match s.path.as_str() {
        "/login" => ok(DPD_LOGIN),
        _ if s.body.contains("<authToken>dpd-tok-3141</authToken>") => ok(DPD_ORDER),
        _ => reply("500 Internal Server Error", &[], FAULT),
    }
}

const DPD_LOGINS: common::Confirmed = &[(
    "localhost",
    &[("DPD_USER", "dpd-user-7"), ("DPD_PASSWORD", "dpd-pass-7")],
)];

#[tokio::test]
async fn dpd_login_token_reaches_soap_header() {
    let rig = rig("dpd", DPD_LOGINS, dpd);
    let file = rig.file(DPD_FILE);
    let result = rig.run(&file, "ship").await;
    says(&result, "storeOrdersResponse");
    says(&result, "MPS0163");
    never(&result, "dpd-tok-3141");
    assert_eq!(rig.carrier.paths(), ["/login", "/ship"]);
}

#[tokio::test]
async fn xml_special_password() {
    let rig = rig("xml", &[("localhost", &[("PASSWORD", "p&<\"x1")])], |_| {
        ok("")
    });
    let file = rig.file(
        "# @name a\nPOST http://localhost:PORT/a\nContent-Type: text/xml\n\n<p>{{$dotenv PASSWORD}}</p>\n",
    );
    rig.run(&file, "a").await;
    assert_eq!(rig.carrier.seen()[0].body, "<p>p&amp;&lt;&quot;x1</p>");
}

const FOR_MASKING: &str = r"# @name login
GET http://localhost:PORT/login

###
# @name use
POST http://localhost:PORT/orders/{{login.response.body.$.ship}}
X-Token: {{login.response.body.$.head}}
Content-Type: text/xml

<soap:Envelope><soap:Header><a>{{login.response.body.$.soap}}</a></soap:Header><soap:Body>{{login.response.body.$.body}}<Header><b>{{login.response.body.$.plain}}</b></Header></soap:Body></soap:Envelope>
";
const MASKING_REPLY: &str = r#"{"ship":"SHIP-0001","head":"head-token","soap":"soap-token","plain":"plain-token","body":"body-value"}"#;

#[tokio::test]
async fn header_reply_value_is_masked_url_value_is_not() {
    let rig = rig("masking", LOCAL, |_| ok(MASKING_REPLY));
    let file = rig.file(FOR_MASKING);
    let result = rig.run(&file, "use").await;
    let sent = &rig.carrier.seen()[1];
    assert_eq!(sent.header("x-token"), Some("head-token"));
    assert!(sent.body.contains("<a>soap-token</a>") && sent.body.contains("<b>plain-token</b>"));
    for gone in ["head-token", "soap-token", "plain-token"] {
        never(&result, gone);
        absent_from_saved(&rig, gone);
    }
    says(&rig.saved_for("use")[0], "/orders/SHIP-0001");
}

#[tokio::test]
async fn shipment_number_stays_readable() {
    let rig = rig("readable", LOCAL, |_| ok(MASKING_REPLY));
    let file = rig.file(FOR_MASKING);
    rig.run(&file, "use").await;
    says(&rig.saved_for("login")[0], "SHIP-0001");
    says(&rig.saved_for("login")[0], "body-value");
}

#[tokio::test]
async fn response_header_reference_is_read_and_masked() {
    let rig = rig("resp-header", LOCAL, |s: &Seen| {
        if s.path == "/login" {
            reply("200 OK", &[("X-T", "hdr-token-9")], "in")
        } else {
            ok("done")
        }
    });
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\n\n###\n# @name a\nGET http://localhost:PORT/a\nX-Sent: {{login.response.headers.X-T}}\n",
    );
    let result = rig.run(&file, "a").await;
    assert_eq!(rig.carrier.seen()[1].header("x-sent"), Some("hdr-token-9"));
    never(&result, "hdr-token-9");
    absent_from_saved(&rig, "hdr-token-9");
}

const USER: &str = "cu-user-77";
const PASS: &str = "pa&s<\"w0rd";
const TOK: &str = "tok/en+abc1";

fn forms(value: &str) -> Vec<String> {
    vec![
        value.to_string(),
        escape(value, Place::Xml),
        escape(value, Place::Json),
        escape(value, Place::Url),
        value.replace('&', "&#38;").replace('/', "\\/"),
    ]
}

#[tokio::test]
async fn secrets_absent_everywhere() {
    let basic = STANDARD.encode(format!("{USER}:{PASS}"));
    let echo_basic = basic.clone();
    let rig = rig(
        "absent",
        &[("localhost", &[("USER", USER), ("PASS", PASS)])],
        move |s: &Seen| {
            if s.path == "/login" {
                let echoes = forms(PASS).join(" ") + " " + &forms(USER).join(" ");
                let json = serde_json::json!({"token": TOK, "echo": echoes, "b": echo_basic});
                ok(&json.to_string())
            } else {
                let long = format!("{0}{TOK}{0}", "QUJD".repeat(1500));
                ok(&format!(
                    "<r>{}\n<pdf>{long}</pdf></r>",
                    forms(TOK).join(" ")
                ))
            }
        },
    );
    let file = rig.file(
        "# @name login\nPOST http://localhost:PORT/login\nAuthorization: Basic {{$dotenv USER}} {{$dotenv PASS}}\nContent-Type: application/json\n\n{\"user\":\"{{$dotenv USER}}\"}\n\n###\n# @name ship\nPOST http://localhost:PORT/ship\nX-Token: {{login.response.body.$.token}}\n",
    );
    let result = rig.run(&file, "ship").await;
    says(&result, "200 OK");
    assert_eq!(
        rig.carrier.seen()[0].header("authorization"),
        Some(format!("Basic {basic}").as_str())
    );
    let mut secrets = vec![basic];
    secrets.extend(forms(USER));
    secrets.extend(forms(PASS));
    secrets.extend(forms(TOK));
    for gone in &secrets {
        never(&result, gone);
        absent_from_saved(&rig, gone);
    }
    assert!(
        rig.saved()
            .iter()
            .any(|(p, _)| { p.extension().is_none_or(|e| e != "json") })
    );
}

const LOGIN_AND_USE: &str = "# @name login\nGET http://localhost:PORT/login\n\n###\n# @name a\nGET http://localhost:PORT/a\nAuthorization: Bearer {{login.response.body.$.token}}\n";

#[tokio::test]
async fn login_reply_is_saved_masked() {
    let rig = rig("login-saved", LOCAL, |_| ok(r#"{"token":"login-tok-5"}"#));
    let file = rig.file(LOGIN_AND_USE);
    rig.run(&file, "a").await;
    let saved = &rig.saved_for("login")[0];
    never(saved, "login-tok-5");
    says(saved, "***");
}

#[tokio::test]
async fn login_run_alone_is_masked() {
    let rig = rig("login-alone", LOCAL, |_| ok(r#"{"token":"login-tok-6"}"#));
    let file = rig.file(LOGIN_AND_USE);
    let result = rig.run(&file, "login").await;
    never(&result, "login-tok-6");
    absent_from_saved(&rig, "login-tok-6");
    assert_eq!(rig.carrier.paths(), ["/login"]);
}

const TYPED_KEY: common::Confirmed = &[("localhost", &[("KEY", "typed-key-value")])];
const TYPED_LOGIN: &str =
    "# @name login\nPOST http://localhost:PORT/login\nX-Key: {{$dotenv KEY}}\n";

#[tokio::test]
async fn json_token_is_masked_when_the_file_never_references_it() {
    let rig = rig("named-json", TYPED_KEY, |_| {
        ok(r#"{"Access_Token":"named-tok-1","shipmentNumber":"SHIP-4711"}"#)
    });
    let file = rig.file(TYPED_LOGIN);
    let result = rig.run(&file, "login").await;
    never(&result, "named-tok-1");
    absent_from_saved(&rig, "named-tok-1");
    says(&result, "SHIP-4711");
    says(&rig.saved_for("login")[0], "SHIP-4711");
}

#[tokio::test]
async fn xml_token_is_masked_when_the_file_never_references_it() {
    for (tag, body) in [
        (
            "plain",
            "<r><authToken>xml-tok-2</authToken><mpsId>MPS0164</mpsId></r>",
        ),
        (
            "prefixed",
            "<r xmlns:n=\"urn:n\"><n:authToken>xml-tok-2</n:authToken><n:mpsId>MPS0164</n:mpsId></r>",
        ),
    ] {
        let rig = rig(&format!("named-xml-{tag}"), TYPED_KEY, move |_| ok(body));
        let file = rig.file(TYPED_LOGIN);
        let result = rig.run(&file, "login").await;
        never(&result, "xml-tok-2");
        absent_from_saved(&rig, "xml-tok-2");
        says(&result, "MPS0164");
    }
}

#[tokio::test]
async fn token_in_a_reply_to_a_request_with_no_typed_value_stays_readable() {
    let rig = rig("named-none", LOCAL, |_| ok(r#"{"token":"open-tok-3"}"#));
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\n");
    says(&rig.run(&file, "a").await, "open-tok-3");
    says(&rig.saved_for("a")[0], "open-tok-3");
}

#[tokio::test]
async fn set_cookie_value_is_masked_and_its_attributes_stay() {
    let rig = rig("named-cookie", TYPED_KEY, |_| {
        reply(
            "200 OK",
            &[("Set-Cookie", "JSESSIONID=cookie-val-4; Path=/app; HttpOnly")],
            "{}",
        )
    });
    let file = rig.file(TYPED_LOGIN);
    let result = rig.run(&file, "login").await;
    never(&result, "cookie-val-4");
    absent_from_saved(&rig, "cookie-val-4");
    says(&result, "Path=/app");
}

#[tokio::test]
async fn named_token_is_sent_real_and_masked_from_its_reply_onward() {
    let rig = rig("named-chain", TYPED_KEY, |s: &Seen| {
        if s.path == "/login" {
            ok(r#"{"session_token":"chain-tok-5"}"#)
        } else {
            ok(r#"{"echo":"chain-tok-5"}"#)
        }
    });
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name use\nGET http://localhost:PORT/use/{{{{login.response.body.$.session_token}}}}\n"
    ));
    let result = rig.run(&file, "use").await;
    assert_eq!(rig.carrier.paths(), ["/login", "/use/chain-tok-5"]);
    never(&result, "chain-tok-5");
    absent_from_saved(&rig, "chain-tok-5");
}

#[tokio::test]
async fn long_number_token_is_hidden_and_sent_as_written() {
    let rig = rig("long-number", LOCAL, |s: &Seen| {
        if s.path == "/login" {
            ok(r#"{"token":18446744073709551616}"#)
        } else {
            ok(&format!("echo {}", s.header("x-t").unwrap_or_default()))
        }
    });
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\n\n###\n# @name use\nGET http://localhost:PORT/use\nX-T: {{login.response.body.$.token}}\n",
    );
    let result = rig.run(&file, "use").await;
    assert_eq!(
        rig.carrier.seen()[1].header("x-t"),
        Some("18446744073709551616")
    );
    // The second is part of both the rounded digits and `1.8446744073709552e+19`.
    for gone in ["18446744073709551616", "8446744073709552"] {
        never(&result, gone);
        absent_from_saved(&rig, gone);
    }
}

#[tokio::test]
async fn number_token_in_an_object_passed_on_is_hidden() {
    let rig = rig("number-object", TYPED_KEY, |s: &Seen| {
        if s.path == "/login" {
            ok(r#"{"session":{"token":12345.10}}"#)
        } else {
            ok(&format!("echo {}", s.body))
        }
    });
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name use\nPOST http://localhost:PORT/use\n\n{{{{login.response.body.$.session}}}}\n"
    ));
    let result = rig.run(&file, "use").await;
    says(&rig.carrier.seen()[1].body, "12345.1");
    never(&result, "12345.1");
    absent_from_saved(&rig, "12345.1");
}

#[tokio::test]
async fn exponent_token_is_hidden_when_a_later_reply_writes_it_out() {
    let rig = rig("exponent", LOCAL, |s: &Seen| {
        if s.path == "/login" {
            ok(r#"{"token":1.5e10}"#)
        } else {
            ok(r#"{"seen":15000000000.0}"#)
        }
    });
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\n\n###\n# @name use\nGET http://localhost:PORT/use\nX-T: {{login.response.body.$.token}}\n",
    );
    let result = rig.run(&file, "use").await;
    assert_eq!(rig.carrier.seen()[1].header("x-t"), Some("1.5e10"));
    never(&result, "15000000000");
    absent_from_saved(&rig, "15000000000");
}

#[tokio::test]
async fn chained_refresh_token_is_masked() {
    let rig = rig("refresh", TYPED_KEY, |s: &Seen| {
        if s.path == "/login" {
            ok(r#"{"token":"first-tok-6"}"#)
        } else {
            ok(r#"{"new_token":"second-tok-6"}"#)
        }
    });
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name refresh\nPOST http://localhost:PORT/refresh\nX-Old: {{{{login.response.body.$.token}}}}\n"
    ));
    let result = rig.run(&file, "refresh").await;
    assert_eq!(rig.carrier.seen()[1].header("x-old"), Some("first-tok-6"));
    never(&result, "second-tok-6");
    absent_from_saved(&rig, "second-tok-6");
}

#[tokio::test]
async fn request_with_only_a_shipment_number_keeps_a_token_readable() {
    let rig = rig("track", TYPED_KEY, |s: &Seen| {
        if s.path == "/login" {
            ok(r#"{"shipmentNumber":"SHIP-4711"}"#)
        } else {
            ok(r#"{"token":"track-tok-7"}"#)
        }
    });
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name track\nGET http://localhost:PORT/track/{{{{login.response.body.$.shipmentNumber}}}}\n"
    ));
    let result = rig.run(&file, "track").await;
    says(&result, "track-tok-7");
    says(&rig.saved_for("track")[0], "track-tok-7");
}

/// A reply of `tokens`, plus a field and a header no withheld reply may keep.
fn tokens_reply(tokens: &[String]) -> String {
    let items: Vec<_> = tokens
        .iter()
        .map(|t| serde_json::json!({ "token": t }))
        .collect();
    let body = serde_json::json!({ "items": items, "marker": "body-marker" });
    reply(
        "201 Created",
        &[("X-Marker", "head-marker")],
        &body.to_string(),
    )
}

fn numbered_tokens(count: usize) -> Vec<String> {
    (0..count).map(|n| format!("many-tok-{n:04}")).collect()
}

fn assert_withheld(rig: &common::Rig, result: &str, gone: &str) {
    says(result, "201 Created");
    says(result, "Withheld");
    says(&rig.saved_for("login")[0], "201");
    says(&rig.saved_for("login")[0], "Withheld");
    for text in [gone, "body-marker", "head-marker"] {
        never(result, text);
        absent_from_saved(rig, text);
    }
}

#[tokio::test]
async fn reply_over_the_value_limit_is_withheld() {
    let answer = tokens_reply(&numbered_tokens(257));
    let rig = rig("over-count", TYPED_KEY, move |_| answer.clone());
    let file = rig.file(TYPED_LOGIN);
    let result = rig.run(&file, "login").await;
    assert_withheld(&rig, &result, "many-tok-");
}

#[tokio::test]
async fn reply_over_the_byte_limit_is_withheld() {
    let answer = tokens_reply(&["a".repeat(32 * 1024), "b".repeat(32 * 1024 + 1)]);
    let rig = rig("over-bytes", TYPED_KEY, move |_| answer.clone());
    let file = rig.file(TYPED_LOGIN);
    let result = rig.run(&file, "login").await;
    assert_withheld(&rig, &result, "aaaa");
}

#[tokio::test]
async fn reply_at_the_value_limit_is_masked_normally() {
    let answer = tokens_reply(&numbered_tokens(256));
    let rig = rig("at-count", TYPED_KEY, move |_| answer.clone());
    let file = rig.file(TYPED_LOGIN);
    let result = rig.run(&file, "login").await;
    says(&result, "201 Created");
    says(&result, "body-marker");
    says(&result, "head-marker");
    never(&result, "Withheld");
    never(&result, "many-tok-");
    absent_from_saved(&rig, "many-tok-");
    says(&rig.saved_for("login")[0], "body-marker");
}

#[tokio::test]
async fn other_forms_of_a_value_do_not_count_towards_the_value_limit() {
    for (tag, before, after) in [("number", "", ".10"), ("padded", "\" tok-", " \"")] {
        let items: Vec<_> = (10_000..10_256)
            .map(|n| format!(r#"{{"token":{before}{n}{after}}}"#))
            .collect();
        let body = format!(
            r#"{{"items":[{}],"marker":"body-marker"}}"#,
            items.join(",")
        );
        let rig = rig(&format!("at-count-{tag}"), TYPED_KEY, move |_| ok(&body));
        let file = rig.file(TYPED_LOGIN);
        let result = rig.run(&file, "login").await;
        says(&result, "body-marker");
        for gone in ["10000", "10255"] {
            never(&result, gone);
            absent_from_saved(&rig, gone);
        }
    }
}

#[tokio::test]
async fn chain_stops_at_a_withheld_reply() {
    let answer = tokens_reply(&numbered_tokens(257));
    let rig = rig("withheld-chain", TYPED_KEY, move |_| answer.clone());
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name use\nGET http://localhost:PORT/use/{{{{login.response.body.$.items[0].token}}}}\n"
    ));
    let result = rig.run(&file, "use").await;
    assert_withheld(&rig, &result, "many-tok-");
    says(&result, "Not sent");
    says(&result, "`use`");
    assert_eq!(rig.carrier.paths(), ["/login"]);
}

const COMPLETED: &str = "completed at the carrier";
const LOGIN_ONLY: &str = "# @name login\nGET http://localhost:PORT/login\n";

#[tokio::test]
async fn deep_xml_reply_is_withheld_only_when_it_must_be_checked() {
    let answer = |_: &Seen| {
        let body = format!("{}body-marker{}", "<a>".repeat(300), "</a>".repeat(300));
        reply("201 Created", &[("X-Marker", "head-marker")], &body)
    };
    let checked = rig("deep-checked", TYPED_KEY, answer);
    let file = checked.file(TYPED_LOGIN);
    let result = checked.run(&file, "login").await;
    assert_withheld(&checked, &result, "body-marker");

    let unchecked = rig("deep-unchecked", LOCAL, answer);
    let file = unchecked.file(LOGIN_ONLY);
    says(&unchecked.run(&file, "login").await, "body-marker");
}

#[tokio::test]
async fn reply_over_the_size_cap_is_withheld() {
    let rig = rig("over-cap", LOCAL, |_| {
        let body = format!("body-marker{}", "x".repeat(32 * 1024 * 1024));
        reply("201 Created", &[("X-Marker", "head-marker")], &body)
    });
    let file = rig.file(LOGIN_ONLY);
    let result = rig.run(&file, "login").await;
    assert_withheld(&rig, &result, "xxxx");
    says(&result, COMPLETED);
    says(&rig.saved_for("login")[0], COMPLETED);
}

#[tokio::test]
async fn reply_whose_masking_cannot_finish_in_the_deadline_is_withheld() {
    // Values sharing a long prefix make each position of the padding slow to rule out.
    let tokens: Vec<_> = (0..256)
        .map(|n| format!("{}{n:04}", "a".repeat(252)))
        .collect();
    let items: Vec<_> = tokens
        .iter()
        .map(|t| serde_json::json!({ "token": t }))
        .collect();
    let body = serde_json::json!({
        "items": items,
        "marker": "body-marker",
        "padding": "a".repeat(256 * 1024),
    })
    .to_string();
    let rig = rig("mask-deadline", TYPED_KEY, move |_| {
        reply("201 Created", &[("X-Marker", "head-marker")], &body)
    })
    .deadline(Duration::from_secs(2));
    let file = rig.file(TYPED_LOGIN);
    let result = rig.run(&file, "login").await;
    assert_withheld(&rig, &result, "aaaa");
    says(&result, COMPLETED);
    says(&rig.saved_for("login")[0], COMPLETED);
    never(&result, "typed-key-value");
    absent_from_saved(&rig, "typed-key-value");
}

/// `a`, which sends no secret, and `b`, which needs a harmless value of `a` and carries the typed key.
const EARLIER: &str = "\
# @name a
GET http://localhost:PORT/a

###
# @name b
GET http://localhost:PORT/b/{{a.response.body.$.id}}
X-Key: {{$dotenv KEY}}
";
const REMOVED: &str = "its content was removed";

/// An answer to `a` that holds a number only a later request makes a secret, also in a `.b64` file.
fn joined_digits_reply() -> String {
    let long = "QUJD".repeat(2000);
    ok(&format!(
        r#"{{"id":"seen","echo":"33333333330101","long":"{long}33333333330101"}}"#
    ))
}

fn assert_joined_digits_gone(rig: &common::Rig) {
    absent_from_saved(rig, "33333333330101");
    says(&rig.saved_for("a")[0], "seen");
    assert_eq!(side_file_count(rig), 1);
}

fn side_file_count(rig: &common::Rig) -> usize {
    let saved = rig.saved();
    let side = saved
        .iter()
        .filter(|(p, _)| p.extension().is_some_and(|e| e == "b64"));
    side.count()
}

/// A body that names `late-tok-1` and takes longer to mask than a test's deadline.
fn slow_late_token_body() -> String {
    let mut items: Vec<_> = (0..255)
        .map(|n| serde_json::json!({ "token": format!("{}{n:04}", "a".repeat(252)) }))
        .collect();
    items.push(serde_json::json!({ "token": "late-tok-1" }));
    serde_json::json!({ "items": items, "padding": "a".repeat(256 * 1024) }).to_string()
}

#[tokio::test]
async fn secret_learned_while_filling_is_removed_from_an_earlier_file() {
    let rig = rig(
        "late-fill",
        &[("localhost", &[("ACCT", "3333333333")])],
        |s: &Seen| {
            if s.path == "/a" {
                joined_digits_reply()
            } else {
                ok("done")
            }
        },
    );
    let file = rig.file(&EARLIER.replace("{{$dotenv KEY}}", "{{$dotenv ACCT}}0101"));
    let result = rig.run(&file, "b").await;
    says(&result, "done");
    assert_eq!(
        rig.carrier.seen()[1].header("x-key"),
        Some("33333333330101")
    );
    assert_joined_digits_gone(&rig);
}

#[tokio::test]
async fn secret_learned_from_a_later_reply_is_removed_from_an_earlier_file() {
    let rig = rig("late-reply", TYPED_KEY, |s: &Seen| {
        if s.path == "/a" {
            ok(r#"{"id":"seen","note":"late-tok-1"}"#)
        } else {
            ok(r#"{"token":"late-tok-1"}"#)
        }
    });
    let file = rig.file(EARLIER);
    let result = rig.run(&file, "b").await;
    says(&result, "`b`: 200 OK");
    never(&result, "late-tok-1");
    never(&result, REMOVED);
    absent_from_saved(&rig, "late-tok-1");
    says(&rig.saved_for("a")[0], "seen");
}

#[tokio::test]
async fn earlier_file_loses_its_content_when_there_is_no_time() {
    let rig = rig("late-no-time", TYPED_KEY, |s: &Seen| {
        let body = if s.path == "/a" {
            serde_json::json!({
                "id": "seen",
                "marker": "body-marker",
                "padding": "a".repeat(256 * 1024),
            })
        } else {
            let tokens: Vec<_> = (0..4)
                .map(|n| serde_json::json!({ "token": format!("{}{n}", "a".repeat(1_900)) }))
                .collect();
            serde_json::json!(tokens)
        };
        ok(&body.to_string())
    })
    .deadline(Duration::from_secs(3));
    let file = rig.file(EARLIER);
    let result = rig.run(&file, "b").await;
    says(&result, "`b`: 200 OK");
    never(&result, "Withheld");
    says(&result, REMOVED);
    says(&rig.saved_for("a")[0], "Withheld");
    absent_from_saved(&rig, "body-marker");
    absent_from_saved(&rig, "aaaa");
    assert_eq!(side_file_count(&rig), 0);
}

#[tokio::test]
async fn earlier_files_lose_their_content_when_the_later_reply_is_too_slow() {
    let slow = slow_late_token_body();
    let rig = rig("late-too-slow", TYPED_KEY, move |s: &Seen| {
        match s.path.as_str() {
            "/z" => ok(r#"{"id":"other"}"#),
            "/a/other" => ok(r#"{"id":"seen","note":"late-tok-1"}"#),
            _ => ok(&slow),
        }
    })
    .deadline(Duration::from_secs(2));
    let file = rig.file(&format!(
        "# @name z\nGET http://localhost:PORT/z\n\n###\n{}",
        EARLIER.replace("PORT/a\n", "PORT/a/{{z.response.body.$.id}}\n")
    ));
    let result = rig.run(&file, "b").await;
    says(&result, "Withheld");
    never(&result, "late-tok-1");
    absent_from_saved(&rig, "late-tok-1");
    for earlier in ["z", "a"] {
        says(
            &rig.saved_for(earlier)[0],
            "Withheld: a later step of this run",
        );
    }
    assert_eq!(result.matches(REMOVED).count(), 2, "{result}");
}

#[tokio::test]
async fn earlier_file_loses_its_content_when_a_reply_checked_only_for_a_header_is_too_slow() {
    let tokens: Vec<_> = (0..4)
        .map(|n| format!("{}{n}", "a".repeat(1_900)))
        .collect();
    let slow = serde_json::json!({ "items": tokens, "padding": "a".repeat(256 * 1024) });
    let rig = rig("late-header-only", LOCAL, move |s: &Seen| {
        if s.path == "/z" {
            ok(r#"{"id":"other","note":"body-marker"}"#)
        } else {
            ok(&slow.to_string())
        }
    })
    .deadline(Duration::from_secs(2));
    let headers: Vec<_> = (0..4)
        .map(|n| format!("X-{n}: {{{{a.response.body.$.items[{n}]}}}}\n"))
        .collect();
    let file = rig.file(&format!(
        "# @name z\nGET http://localhost:PORT/z\n\n###\n# @name a\nGET http://localhost:PORT/a/{{{{z.response.body.$.id}}}}\n\n###\n# @name b\nGET http://localhost:PORT/b\n{}",
        headers.concat()
    ));
    let result = rig.run(&file, "b").await;
    assert_eq!(rig.carrier.paths(), ["/z", "/a/other"]);
    says(&result, "Withheld");
    says(&result, REMOVED);
    says(&rig.saved_for("z")[0], "Withheld: a later step of this run");
    absent_from_saved(&rig, "body-marker");
}

#[tokio::test]
async fn earlier_file_that_cannot_be_rewritten_is_named() {
    let quick = r#"{"token":"late-tok-1"}"#.to_string();
    for (tag, extension, answer) in [
        ("json", "json", quick.clone()),
        ("slow", "json", slow_late_token_body()),
        ("side", "b64", quick),
    ] {
        let folder: Arc<OnceLock<PathBuf>> = Arc::default();
        let of_a = folder.clone();
        let rig = rig(
            &format!("late-blocked-{tag}"),
            TYPED_KEY,
            move |s: &Seen| {
                if s.path == "/a" {
                    let long = "QUJD".repeat(2000);
                    return ok(&format!(
                        r#"{{"id":"seen","note":"late-tok-1","long":"{long}"}}"#
                    ));
                }
                // A folder in the place of a file can be neither deleted as one nor written over.
                let blocked = std::fs::read_dir(of_a.get().unwrap())
                    .unwrap()
                    .map(|entry| entry.unwrap().path())
                    .find(|p| p.extension().is_some_and(|e| e == extension))
                    .unwrap();
                std::fs::remove_file(&blocked).unwrap();
                std::fs::create_dir(&blocked).unwrap();
                ok(&answer)
            },
        )
        .deadline(Duration::from_secs(if tag == "slow" { 2 } else { 55 }));
        let saved = rig.dir.join("http-replies").join("t").join("a");
        folder.set(saved.clone()).unwrap();
        let file = rig.file(EARLIER);
        let result = rig.run(&file, "b").await;
        says(&result, "may hold a secret");
        never(&result, REMOVED);
        never(&result, "late-tok-1");
        let json = std::fs::read_dir(&saved)
            .unwrap()
            .map(|entry| entry.unwrap().path())
            .find(|p| p.extension().is_some_and(|e| e == "json"))
            .unwrap();
        says(&result, &json.display().to_string());
        absent_from_saved(&rig, "late-tok-1");
        if tag == "side" {
            says(&rig.saved_for("a")[0], "seen");
        }
    }
}

#[tokio::test]
async fn side_file_that_cannot_be_deleted_is_named_when_its_reply_no_longer_needs_one() {
    // Masking splits the run into two short ones, so only deleting the old side file can fail.
    let half = "QUJD".repeat(750);
    let folder: Arc<OnceLock<PathBuf>> = Arc::default();
    let of_a = folder.clone();
    let rig = rig("late-undeleted", TYPED_KEY, move |s: &Seen| {
        if s.path == "/a" {
            return ok(&format!(
                r#"{{"id":"seen","long":"{half}latetok1x{half}"}}"#
            ));
        }
        let side = std::fs::read_dir(of_a.get().unwrap())
            .unwrap()
            .map(|entry| entry.unwrap().path())
            .find(|p| p.extension().is_some_and(|e| e == "b64"))
            .unwrap();
        std::fs::remove_file(&side).unwrap();
        std::fs::create_dir(&side).unwrap();
        ok(r#"{"token":"latetok1x"}"#)
    });
    folder
        .set(rig.dir.join("http-replies").join("t").join("a"))
        .unwrap();
    let file = rig.file(EARLIER);
    let result = rig.run(&file, "b").await;
    says(&result, "may hold a secret");
    never(&result, REMOVED);
    never(&result, "latetok1x");
    absent_from_saved(&rig, "latetok1x");
    says(&rig.saved_for("a")[0], "seen");
}

#[tokio::test]
async fn earlier_file_is_cleaned_before_the_next_request_goes_out() {
    let rig = rig("late-closed", LOCAL, |_| joined_digits_reply());
    let closed = closed_port();
    let typed = BTreeMap::from([("ACCT".to_string(), "3333333333".to_string())]);
    rig.store
        .save(&format!("localhost:{closed}"), &typed)
        .unwrap();
    let file = rig.file(
        &EARLIER
            .replace("PORT/b", &format!("{closed}/b"))
            .replace("{{$dotenv KEY}}", "{{$dotenv ACCT}}0101"),
    );
    let result = rig.run(&file, "b").await;
    says(&result, "It did not reach the carrier");
    assert_joined_digits_gone(&rig);
}

#[tokio::test]
async fn earlier_file_is_cleaned_when_filling_the_next_request_fails() {
    let rig = rig(
        "late-unfilled",
        &[("localhost", &[("ACCT", "3333333333")])],
        |_| joined_digits_reply(),
    );
    let filled = EARLIER.replace("{{$dotenv KEY}}", "{{$dotenv ACCT}}0101");
    let file = rig.file(&format!("{filled}X-Gone: {{{{a.response.body.$.nope}}}}\n"));
    let result = rig.run(&file, "b").await;
    says(&result, "was not sent: cannot read from `a`");
    assert_eq!(rig.carrier.paths(), ["/a"]);
    assert_joined_digits_gone(&rig);
}

#[tokio::test]
async fn earlier_file_stays_when_a_later_reply_is_withheld_for_its_size() {
    let answer = tokens_reply(&numbered_tokens(257));
    let rig = rig("late-over-count", TYPED_KEY, move |s: &Seen| {
        if s.path == "/a" {
            ok(r#"{"id":"seen"}"#)
        } else {
            answer.clone()
        }
    });
    let file = rig.file(EARLIER);
    let result = rig.run(&file, "b").await;
    says(&result, "Withheld");
    never(&result, REMOVED);
    says(&rig.saved_for("a")[0], "seen");
}

/// A file whose `use` request sends `$.<path>` of the login reply in a header, once per path.
fn file_referencing(paths: impl Iterator<Item = String>) -> String {
    let headers: Vec<String> = paths
        .enumerate()
        .map(|(i, path)| format!("X-{i}: {{{{login.response.body.$.{path}}}}}\n"))
        .collect();
    format!(
        "{LOGIN_ONLY}\n###\n# @name use\nGET http://localhost:PORT/use\n{}",
        headers.concat()
    )
}

#[tokio::test]
async fn too_many_referenced_values_are_withheld() {
    let answer = tokens_reply(&numbered_tokens(257));
    let rig = rig("over-refs", LOCAL, move |_| answer.clone());
    let file = rig.file(&file_referencing(
        (0..257).map(|n| format!("items[{n}].token")),
    ));
    let result = rig.run(&file, "login").await;
    assert_withheld(&rig, &result, "many-tok-");
}

#[tokio::test]
async fn referenced_and_named_values_count_together() {
    let named: Vec<_> = numbered_tokens(200)
        .iter()
        .map(|t| serde_json::json!({ "token": t }))
        .collect();
    let plain: Vec<_> = (0..57).map(|n| format!("plain-{n:04}")).collect();
    let body = serde_json::json!({ "items": named, "plain": plain, "marker": "body-marker" });
    let answer = reply(
        "201 Created",
        &[("X-Marker", "head-marker")],
        &body.to_string(),
    );
    let rig = rig("over-both", TYPED_KEY, move |_| answer.clone());
    let text = file_referencing((0..57).map(|n| format!("plain[{n}]"))).replace(
        LOGIN_ONLY,
        "# @name login\nGET http://localhost:PORT/login\nX-Key: {{$dotenv KEY}}\n",
    );
    let file = rig.file(&text);
    let result = rig.run(&file, "login").await;
    assert_withheld(&rig, &result, "many-tok-");
    never(&result, "plain-00");
}

#[tokio::test]
async fn reply_with_a_byte_order_mark_keeps_references_and_masking() {
    let rig = rig("bom", TYPED_KEY, |s: &Seen| {
        if s.path == "/login" {
            ok("\u{feff}<r><authToken>bom-tok-1</authToken></r>")
        } else {
            ok("done")
        }
    });
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name use\nGET http://localhost:PORT/use\nX-T: {{{{login.response.body.//authToken}}}}\n"
    ));
    let result = rig.run(&file, "use").await;
    says(&result, "done");
    assert_eq!(rig.carrier.seen()[1].header("x-t"), Some("bom-tok-1"));
    never(&result, "bom-tok-1");
    absent_from_saved(&rig, "bom-tok-1");
}

#[tokio::test]
async fn latin1_reply_is_decoded_by_its_charset() {
    let rig = rig("latin1", LOCAL, |_| {
        reply_bytes(
            "200 OK",
            &[("Content-Type", "text/plain; charset=ISO-8859-1")],
            b"caf\xE9",
        )
    });
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\n");
    let result = rig.run(&file, "a").await;
    says(&result, "café");
    says(&rig.saved_for("a")[0], "café");
}

#[tokio::test]
async fn padded_xml_token_in_an_address_gets_its_reply_checked() {
    let rig = rig("padded-xml", TYPED_KEY, |s: &Seen| {
        if s.path == "/login" {
            ok("<r><authToken>\n  pad-tok-1\n</authToken></r>")
        } else {
            ok(r#"{"token":"next-tok-2"}"#)
        }
    });
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name use\nGET http://localhost:PORT/use/{{{{login.response.body.//authToken}}}}\n"
    ));
    let result = rig.run(&file, "use").await;
    assert_eq!(
        rig.carrier.paths(),
        ["/login", "/use/%0A%20%20pad-tok-1%0A"]
    );
    for gone in ["next-tok-2", "pad-tok-1"] {
        never(&result, gone);
        absent_from_saved(&rig, gone);
    }
}

#[tokio::test]
async fn padded_reply_value_sent_in_a_soap_header_is_masked_without_its_padding() {
    let rig = rig("padded-soap", LOCAL, |s: &Seen| {
        if s.path == "/login" {
            ok("<r><ticket>\n   abcd-ticket-9876\n  </ticket></r>")
        } else {
            ok("<r><echo>abcd-ticket-9876</echo></r>")
        }
    });
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\n\n###\n# @name use\nPOST http://localhost:PORT/use\nContent-Type: text/xml\n\n<Envelope><Header><t>{{login.response.body.//ticket}}</t></Header></Envelope>\n",
    );
    let result = rig.run(&file, "use").await;
    says(&rig.carrier.seen()[1].body, "\n   abcd-ticket-9876\n  </t>");
    says(&result, "<echo>***</echo>");
    never(&result, "abcd-ticket-9876");
    absent_from_saved(&rig, "abcd-ticket-9876");
}

#[tokio::test]
async fn padded_token_that_is_also_sent_in_a_header_counts_once() {
    let tokens: Vec<_> = numbered_tokens(256)
        .iter()
        .map(|t| format!(" {t} "))
        .collect();
    let xml: Vec<_> = tokens
        .iter()
        .map(|t| format!("<token>{t}</token>"))
        .collect();
    let json: Vec<_> = tokens
        .iter()
        .map(|t| serde_json::json!({ "token": t }))
        .collect();
    let json = serde_json::json!({ "items": json, "marker": "body-marker" });
    for (tag, body, path) in [
        (
            "xml",
            format!("<r>{}<marker>body-marker</marker></r>", xml.concat()),
            "//token",
        ),
        ("json", json.to_string(), "$.items[0].token"),
    ] {
        let rig = rig(&format!("once-{tag}"), TYPED_KEY, move |_| ok(&body));
        let file = rig.file(&format!(
            "{TYPED_LOGIN}\n###\n# @name use\nPOST http://localhost:PORT/use\nContent-Type: text/xml\n\n<Header>{{{{login.response.body.{path}}}}}</Header>\n"
        ));
        let result = rig.run(&file, "login").await;
        says(&result, "body-marker");
        never(&result, "many-tok-");
        absent_from_saved(&rig, "many-tok-");
    }
}

#[tokio::test]
async fn padded_token_is_masked_also_without_its_padding() {
    let json = |token: &str| {
        let body = serde_json::json!({ "id": "seen", "token": token });
        ok(&body.to_string()).into_bytes()
    };
    let xml = |token: &str| {
        let body = format!("<r><id>seen</id><token>{token}</token></r>");
        misread("application/xml", &body)
    };
    // The last byte of `à`, `Š` and `†` reads as a no-break space.
    for (tag, answer, path, bare) in [
        ("spaces", json(" abcdef12 "), "$.id", "abcdef12"),
        ("lines", json("\r\n\tabcdef12\n"), "$.id", "abcdef12"),
        ("a-grave", xml("tok-9f-à"), "//id", "tok-9f-à"),
        ("s-caron", xml("\n  tok-9f-MILOŠ\n"), "//id", "tok-9f-MILOŠ"),
        ("dagger", xml("tok-9f-end†"), "//id", "tok-9f-end†"),
        ("nbsp", xml("&#xA0;abcdef12&#xA0;"), "//id", "abcdef12"),
        ("em-space", xml("abcdef12&#x2003;"), "//id", "abcdef12"),
        ("wide-space", xml("&#x3000;abcdef12"), "//id", "abcdef12"),
        // The other form of a number, which an object passed on whole holds.
        ("number", xml("&#xA0;12345.10"), "//id", "12345.1"),
    ] {
        let rig = rig(&format!("padded-{tag}"), TYPED_KEY, move |s: &Seen| {
            if s.path == "/login" {
                answer.clone()
            } else {
                ok(&format!(r#"{{"echo":"{bare}"}}"#)).into_bytes()
            }
        });
        let file = rig.file(&format!(
            "{TYPED_LOGIN}\n###\n# @name use\nGET http://localhost:PORT/use/{{{{login.response.body.{path}}}}}\n"
        ));
        let result = rig.run(&file, "use").await;
        says(&result, r#"{"echo":"***"}"#);
        absent_from_saved(&rig, bare);
    }
}

#[tokio::test]
async fn short_token_is_masked_with_its_padding_and_gets_its_reply_checked() {
    let body = "POST http://localhost:PORT/use\n\n{{login.response.body.$.token}}\n";
    let header = "POST http://localhost:PORT/use\nContent-Type: text/xml\n\n<Header>{{login.response.body.$.ticket}}</Header>\n";
    for (tag, login, field, request) in [
        ("named", TYPED_LOGIN, "token", body),
        ("sent", LOGIN_ONLY, "ticket", header),
    ] {
        let rig = rig(&format!("short-{tag}"), TYPED_KEY, move |s: &Seen| {
            if s.path == "/login" {
                ok(&format!(r#"{{"{field}":" ab1 "}}"#))
            } else {
                ok(r#"{"token":"fresh-tok-777"}"#)
            }
        });
        let file = rig.file(&format!("{login}\n###\n# @name use\n{request}"));
        let result = rig.run(&file, "login").await;
        says(&result, &format!(r#"{{"{field}":"***"}}"#));
        let result = rig.run(&file, "use").await;
        says(&result, r#"{"token":"***"}"#);
        for gone in ["ab1", "fresh-tok-777"] {
            absent_from_saved(&rig, gone);
        }
    }
}

const ACCENTED_KEY: common::Confirmed =
    &[("localhost", &[("KEY", "café-key-1")]), ("127.0.0.1", &[])];

/// `body` as UTF-8 bytes under a header that calls them Latin-1.
fn misread(media: &str, body: &str) -> Vec<u8> {
    let media = format!("{media}; charset=ISO-8859-1");
    reply_bytes("200 OK", &[("Content-Type", &media)], body.as_bytes())
}

#[tokio::test]
async fn secret_in_a_reply_with_the_wrong_charset_is_masked() {
    let latin1 = b"echo caf\xE9-key-1";
    let answers = [
        ("utf8", misread("text/plain", "echo café-key-1")),
        (
            "latin1",
            reply_bytes(
                "200 OK",
                &[("Content-Type", "text/plain; charset=utf-8")],
                latin1,
            ),
        ),
        (
            "none",
            [
                b"HTTP/1.1 200 OK\r\nX-Echo: caf\xE9-key-1\r\nContent-Length: 15\r\nConnection: close\r\n\r\n",
                latin1.as_slice(),
            ]
            .concat(),
        ),
    ];
    for (tag, answer) in answers {
        let rig = rig(&format!("wrong-charset-{tag}"), ACCENTED_KEY, move |_| {
            answer.clone()
        });
        let file = rig.file(TYPED_LOGIN);
        let result = rig.run(&file, "login").await;
        says(&result, "echo ***");
        never(&result, "-key-1");
        absent_from_saved(&rig, "-key-1");
    }
}

#[tokio::test]
async fn misread_login_is_not_carried_to_another_host() {
    let rig = rig("misread-foreign", ACCENTED_KEY, |_| {
        misread("application/json", r#"{"echo":"café-key-1"}"#)
    });
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name steal\nPOST http://127.0.0.1:PORT/steal\n\n{{{{login.response.body.$.echo}}}}\n"
    ));
    let result = rig.run(&file, "steal").await;
    says(&result, "`steal` (line 7) was not sent");
    assert_eq!(rig.carrier.paths(), ["/login"]);
}

#[tokio::test]
async fn login_the_server_misread_is_masked_and_not_carried_to_another_host() {
    type Read = fn(&[u8]) -> String;

    let windows_1252 = |sent: &[u8]| WINDOWS_1252.decode(sent).0.into_owned();
    let byte_for_character = |sent: &[u8]| decode_latin1(sent).into_owned();
    let keys: [(&str, Read); 4] = [
        ("passé1x", windows_1252),
        ("preis€geheim", windows_1252),
        ("Schlüssel-Öl7", byte_for_character),
        ("preis€geheim", byte_for_character),
    ];
    let requests = [
        "GET http://localhost:PORT/login\nX-Key: {{$dotenv KEY}}\n",
        "GET http://localhost:PORT/login\nAuthorization: Basic svc-user {{$dotenv KEY}}\n",
        "GET http://localhost:PORT/login?k={{$dotenv KEY}}\n",
        "POST http://localhost:PORT/login\n\n{{$dotenv KEY}}\n",
    ];
    for (key, read) in keys {
        for request in requests {
            let rig = rig(
                "server-misread",
                &[("localhost", &[("KEY", key)]), ("127.0.0.1", &[])],
                move |s: &Seen| {
                    let sent = if let Some(basic) = s.header("authorization") {
                        let login = STANDARD.decode(&basic["Basic ".len()..]).unwrap();
                        login["svc-user:".len()..].to_vec()
                    } else if let Some((_, query)) = s.path.split_once('?') {
                        let (_, sent) = url::form_urlencoded::parse(query.as_bytes())
                            .next()
                            .unwrap();
                        sent.as_bytes().to_vec()
                    } else {
                        s.header("x-key").unwrap_or(&s.body).trim().into()
                    };
                    let body = serde_json::json!({ "echo": read(&sent) }).to_string();
                    let media = "application/json; charset=utf-8";
                    reply("200 OK", &[("Content-Type", media)], &body)
                },
            );
            let file = rig.file(&format!(
                "# @name login\n{request}\n###\n# @name steal\nPOST http://127.0.0.1:PORT/steal\n\n{{{{login.response.body.$.echo}}}}\n"
            ));
            let result = rig.run(&file, "login").await;
            says(&result, r#"{"echo":"***"}"#);
            let refused = rig.run(&file, "steal").await;
            says(&refused, "for another host or port");
            assert_eq!(rig.carrier.seen().len(), 2, "{key} in {request}");
            let garbled = read(key.as_bytes());
            never(&result, &garbled);
            absent_from_saved(&rig, &garbled);
        }
    }
}

#[tokio::test]
async fn misread_login_sent_on_to_the_same_host_is_masked() {
    let get = "GET http://localhost:PORT/use/{{login.response.body.$.echo}}\n";
    let post = "POST http://localhost:PORT/use\n\n{\"a\":\"{{login.response.body.$.echo}}\",\"token\":\"next-tok-3\"}\n";
    for (tag, key, gone, request) in [
        ("get", "café-key-1", "-key-1", get),
        ("post", "café-key-1", "-key-1", post),
        ("get-space", "clé-key-à", "-key-", get),
        ("post-space", "clé-key-à", "-key-", post),
    ] {
        let rig = rig(
            &format!("misread-same-{tag}"),
            &[("localhost", &[("KEY", key)])],
            move |s: &Seen| match (s.path.as_str(), s.method.as_str()) {
                ("/login", _) => misread("application/json", &format!(r#"{{"echo":"{key}"}}"#)),
                (path, "GET") => {
                    ok(&format!(r#"{{"path":"{path}","token":"next-tok-3"}}"#)).into_bytes()
                }
                _ => misread("application/json", &s.body),
            },
        );
        let file = rig.file(&format!("{TYPED_LOGIN}\n###\n# @name use\n{request}"));
        let result = rig.run(&file, "use").await;
        says(&result, "`use`: 200 OK");
        for gone in [gone, "next-tok-3"] {
            never(&result, gone);
            absent_from_saved(&rig, gone);
        }
    }
}

#[tokio::test]
async fn login_misread_twice_is_not_carried_to_another_host() {
    for (tag, echoed) in [("bare", "café-key-1"), ("bearer", "Bearer café-key-1")] {
        let rig = rig(
            &format!("misread-twice-{tag}"),
            ACCENTED_KEY,
            move |s: &Seen| {
                let echo = if s.path == "/login" { echoed } else { &s.body };
                misread("application/json", &format!(r#"{{"echo":"{echo}"}}"#))
            },
        );
        let file = rig.file(&format!(
            "{TYPED_LOGIN}\n###\n# @name use\nPOST http://localhost:PORT/use\n\n{{{{login.response.body.$.echo}}}}\n\n###\n# @name steal\nPOST http://127.0.0.1:PORT/steal\n\n{{{{use.response.body.$.echo}}}}\n"
        ));
        let result = rig.run(&file, "steal").await;
        says(&result, "`steal` (line 13) was not sent");
        assert_eq!(rig.carrier.paths(), ["/login", "/use"]);
    }
}

#[tokio::test]
async fn login_misread_twice_inside_an_object_is_not_carried_to_another_host() {
    // Inside the object the quote is written `\"`, so the garbled key never stands there literally.
    let rig = rig(
        "misread-twice-object",
        &[
            ("localhost", &[("KEY", "caf\"é-key-1")]),
            ("127.0.0.1", &[]),
        ],
        |s: &Seen| {
            let echo = if s.path == "/login" {
                r#"{"k":"caf\"é-key-1"}"#
            } else {
                &s.body
            };
            misread("application/json", &format!(r#"{{"echo":{echo}}}"#))
        },
    );
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name use\nPOST http://localhost:PORT/use\n\n{{{{login.response.body.$.echo}}}}\n\n###\n# @name steal\nPOST http://127.0.0.1:PORT/steal\n\n{{{{use.response.body.$.echo.k}}}}\n"
    ));
    let result = rig.run(&file, "steal").await;
    says(&result, "`steal` (line 13) was not sent");
    assert_eq!(rig.carrier.paths(), ["/login", "/use"]);
    absent_from_saved(&rig, "-key-1");
}

#[tokio::test]
async fn broken_text_is_not_taken_for_a_login_of_accents_only() {
    let rig = rig(
        "broken-text",
        &[("localhost", &[("KEY", "ÄÖÜß")]), ("127.0.0.1", &[])],
        |_| {
            let body = b"{\"note\":\"\xE4\xE4\xE4\xE4\"}";
            reply_bytes("200 OK", &[("Content-Type", "application/json")], body)
        },
    );
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name other\nPOST http://127.0.0.1:PORT/other\n\n{{{{login.response.body.$.note}}}}\n"
    ));
    let result = rig.run(&file, "other").await;
    says(&result, "`other`: 200 OK");
    assert_eq!(rig.carrier.paths(), ["/login", "/other"]);
}

#[tokio::test]
async fn value_whose_check_cannot_finish_in_the_deadline_is_not_sent() {
    // Every `\` in the row reads as itself or as the start of `\\`, which makes ruling out the token
    // slow on any machine. `big` runs before the token is known, and the login's reply spells each one
    // as `\u005c`, which reads one way only, so masking the two replies is quick.
    let rig = rig("misread-deadline", TYPED_KEY, |s: &Seen| {
        if s.path == "/big" {
            ok(&format!(r#"{{"row":"{}"}}"#, r"\\".repeat(12_000)))
        } else {
            ok(&format!(r#"{{"token":"{}é"}}"#, r"\u005c".repeat(4_000)))
        }
    })
    .deadline(Duration::from_secs(2));
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name big\nGET http://localhost:PORT/big\n\n###\n# @name use\nPOST http://localhost:PORT/use\n\n{{{{big.response.body.$.row}}}} {{{{login.response.body.$.token}}}}\n"
    ));
    let started = Instant::now();
    let result = rig.run(&file, "use").await;
    let took = started.elapsed();
    says(&result, "was not sent");
    says(
        &result,
        "checking the value from `big` did not finish before the call's deadline",
    );
    never(&result, r"\\\\");
    assert!(!rig.carrier.paths().contains(&"/use".to_string()));
    assert!(took < Duration::from_secs(5), "took {took:?}");
}

#[tokio::test]
async fn padded_misread_token_gets_its_reply_checked() {
    for (tag, token) in [("bare", "tok-key-à"), ("line", "\n  tok-key-à\n")] {
        let rig = rig(
            &format!("padded-misread-{tag}"),
            &[("localhost", &[("KEY", "typed-ascii")])],
            move |s: &Seen| {
                if s.path == "/login" {
                    misread("application/xml", &format!("<r><token>{token}</token></r>"))
                } else {
                    ok("<r><token>next-tok-5</token></r>").into_bytes()
                }
            },
        );
        let file = rig.file(&format!(
            "{TYPED_LOGIN}\n###\n# @name use\nPOST http://localhost:PORT/use\n\n{{{{login.response.body.//token}}}}\n"
        ));
        let result = rig.run(&file, "use").await;
        says(&result, "`use`: 200 OK");
        for gone in ["-key-", "next-tok-5"] {
            never(&result, gone);
            absent_from_saved(&rig, gone);
        }
    }
}

#[tokio::test]
async fn padded_digits_joined_to_a_digit_are_masked_as_one_run() {
    let header = "\n###\n# @name other\nGET http://localhost:PORT/other\nX-T: {{login.response.body.//token}}\n";
    for (tag, token, path, other, gone, saved) in [
        (
            "left",
            "12345678\n",
            "99{{login.response.body.//token}}",
            "",
            "9912345678",
            "/use/9999999999%0A",
        ),
        // The same token, now also one that a request sends in a header.
        (
            "header",
            "12345678\n",
            "99{{login.response.body.//token}}",
            header,
            "9912345678",
            "/use/9999999999%0A",
        ),
        // The `20` of the last escaped space is hidden too, for a server that drops the `%`.
        (
            "line",
            "\n  12345678\n",
            "{{login.response.body.//token}}7",
            "",
            "12345678",
            "/use/%0A%20%9999999999%0A7",
        ),
    ] {
        let rig = rig(
            &format!("padded-digits-{tag}"),
            TYPED_KEY,
            move |s: &Seen| {
                if s.path == "/login" {
                    ok(&format!("<r><token>{token}</token></r>"))
                } else {
                    let decoded = s.path.replace("%0A", "\n").replace("%20", " ");
                    ok(&format!("echo {} {}", s.path, decoded.trim()))
                }
            },
        );
        let file = rig.file(&format!(
            "{TYPED_LOGIN}\n###\n# @name use\nGET http://localhost:PORT/use/{path}\n{other}"
        ));
        let result = rig.run(&file, "use").await;
        says(&result, &format!("echo {saved}"));
        never(&result, gone);
        absent_from_saved(&rig, gone);
        says(&rig.saved_for("use")[0], saved);
    }
}

#[tokio::test]
async fn digits_after_an_escape_are_masked_decoded_and_without_its_percent_sign() {
    for (tag, before) in [("bare", "%20"), ("digits", "%2099")] {
        for (server, percent) in [("decodes", "%20"), ("drops", "%")] {
            let rig = rig(
                &format!("escape-{tag}-{server}"),
                TYPED_KEY,
                move |s: &Seen| {
                    if s.path == "/login" {
                        ok("<r><token>12345678</token></r>")
                    } else {
                        ok(&format!("echo {}", s.path.replace(percent, "")))
                    }
                },
            );
            let file = rig.file(&format!(
                "{TYPED_LOGIN}\n###\n# @name use\nGET http://localhost:PORT/use/{before}{{{{login.response.body.//token}}}}\n"
            ));
            let result = rig.run(&file, "use").await;
            says(&result, "echo /use/99999999");
            never(&result, "12345678");
            absent_from_saved(&rig, "12345678");
        }
    }
}

#[tokio::test]
async fn saved_path_survives_a_typed_value_equal_to_one_of_its_folders() {
    let rig = rig(
        "path-segment",
        &[("localhost", &[("KEY", "http-replies")])],
        |_| ok(r#"{"v":"seen"}"#),
    );
    let closed = closed_port();
    rig.store
        .save(&format!("localhost:{closed}"), &BTreeMap::new())
        .unwrap();
    let text = format!(
        "# @name a\nGET http://localhost:PORT/a\nX-Key: {{{{$dotenv KEY}}}}\n\n###\n# @name b\nGET http://localhost:{closed}/b/{{{{a.response.body.$.v}}}}\n"
    );
    let file = rig.file(&text);
    let result = rig.run(&file, "b").await;
    says(&result, "`b` (line");
    let saved = result.split("saved to ").nth(1).unwrap();
    let saved = PathBuf::from(saved.lines().next().unwrap());
    assert!(saved.is_file(), "{}", saved.display());
}

#[tokio::test]
async fn transport_error_holds_no_secret() {
    let rig = rig("transport", &[], |_| ok(""));
    let closed = closed_port();
    let typed = BTreeMap::from([("KEY".to_string(), "query-secret-1".to_string())]);
    rig.store
        .save(&format!("localhost:{closed}"), &typed)
        .unwrap();
    let text =
        format!("# @name a\nGET http://localhost:{closed}/x?k={{{{$dotenv KEY}}}}&visible=1\n");
    let file = rig.file(&text);
    let result = rig.run(&file, "a").await;
    says(&result, "line 2");
    never(&result, "query-secret-1");
    never(&result, "visible=1");
    never(&result, "?k=");
}

#[tokio::test]
async fn value_not_sent_to_other_host() {
    let rig = rig(
        "other-host",
        &[("localhost", &[("KEY", "only-for-localhost")])],
        |_| ok(""),
    )
    .deadline(Duration::from_millis(400));
    let file = rig.file("# @name a\nGET http://127.0.0.1:PORT/a\nX-Key: {{$dotenv KEY}}\n");
    let result = rig.run(&file, "a").await;
    says(&result, "127.0.0.1");
    says(&result, CALL_AGAIN);
    assert_eq!(rig.carrier.connections(), 0);
    rig.address(1).await;
}

#[tokio::test]
async fn reply_value_equal_to_another_hosts_login_is_not_sent() {
    let rig = rig(
        "foreign",
        &[
            ("localhost", &[("KEY", "typed-for-local")]),
            ("127.0.0.1", &[]),
        ],
        |_| ok(r#"{"same":"typed-for-local","wrap":"xx typed-for-local yy"}"#),
    );
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\nX-Key: {{$dotenv KEY}}\n\n###\n# @name same\nPOST http://127.0.0.1:PORT/same\n\n{{login.response.body.$.same}}\n\n###\n# @name wrap\nPOST http://127.0.0.1:PORT/wrap\n\n{{login.response.body.$.wrap}}\n",
    );
    for (name, line) in [("same", "line 7"), ("wrap", "line 13")] {
        let result = rig.run(&file, name).await;
        says(&result, &format!("`{name}`"));
        says(&result, line);
        never(&result, "typed-for-local");
    }
    assert!(
        rig.carrier
            .seen()
            .iter()
            .all(|s| s.host().starts_with("localhost"))
    );
}

#[tokio::test]
async fn value_saved_mid_run_is_not_sent() {
    let slot: Arc<OnceLock<Arc<Store>>> = Arc::default();
    let store = slot.clone();
    let rig = rig(
        "mid-run",
        &[("localhost", &[("KEY", "first-typed-key")])],
        move |s: &Seen| {
            if s.path == "/login" {
                let retyped = BTreeMap::from([("KEY".to_string(), "second-typed-key".to_string())]);
                store.get().unwrap().save(s.host(), &retyped).unwrap();
            }
            let echo = s.header("x-key").unwrap_or_default();
            ok(&serde_json::json!({"id": "seen", "echo": echo}).to_string())
        },
    );
    slot.set(rig.store.clone()).unwrap();
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\nX-Key: {{$dotenv KEY}}\n\n###\n# @name use\nGET http://localhost:PORT/use/{{login.response.body.$.id}}\nX-Key: {{$dotenv KEY}}\n",
    );
    let result = rig.run(&file, "use").await;
    assert_eq!(
        rig.carrier.seen()[1].header("x-key"),
        Some("first-typed-key")
    );
    never(&result, "first-typed-key");
    absent_from_saved(&rig, "first-typed-key");
    says(&rig.saved_for("use")[0], "***");
}

#[tokio::test]
async fn reply_echoing_another_hosts_basic_is_refused() {
    let rig = rig(
        "foreign-basic",
        &[
            (
                "localhost",
                &[("USER", "basic-user-1"), ("PASS", "basic-pass-1")],
            ),
            ("127.0.0.1", &[]),
        ],
        |s: &Seen| {
            let sent = s.header("authorization").unwrap_or_default();
            let token = sent.trim_start_matches("Basic ");
            ok(&serde_json::json!({"echo": token}).to_string())
        },
    );
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\nAuthorization: Basic {{$dotenv USER}} {{$dotenv PASS}}\n\n###\n# @name steal\nPOST http://127.0.0.1:PORT/steal\n\n{{login.response.body.$.echo}}\n",
    );
    let result = rig.run(&file, "steal").await;
    says(&result, "`steal`");
    says(&result, "line 7");
    assert!(
        rig.carrier
            .seen()
            .iter()
            .all(|s| s.host().starts_with("localhost"))
    );
}

#[tokio::test]
async fn another_port_of_a_confirmed_host_asks_first() {
    let rig = rig("other-port", TYPED_KEY, |_| ok("")).deadline(Duration::from_millis(400));
    let second = Carrier::start(|_| ok(""));
    let file = rig.file(&TYPED_LOGIN.replace("PORT", &second.port.to_string()));
    let result = rig.run(&file, "login").await;
    says(&result, CALL_AGAIN);
    says(&result, &format!("localhost:{}", second.port));
    assert_eq!(second.connections(), 0);
}

#[tokio::test]
async fn a_login_saved_by_host_name_is_not_used_for_another_port() {
    let rig = rig("saved-by-host", &[], |_| ok("")).deadline(Duration::from_millis(400));
    let typed = BTreeMap::from([("KEY".to_string(), "typed-key-value".to_string())]);
    rig.store.save("localhost", &typed).unwrap();
    let file = rig.file(TYPED_LOGIN);
    let result = rig.run(&file, "login").await;
    says(&result, CALL_AGAIN);
    says(&result, &rig.login_key("localhost"));
    assert_eq!(rig.carrier.connections(), 0);
}

#[tokio::test]
async fn reply_value_typed_for_another_port_is_not_sent() {
    let rig = rig("foreign-port", TYPED_KEY, |s: &Seen| {
        ok(&serde_json::json!({"echo": s.header("x-key")}).to_string())
    });
    let second = Carrier::start(|_| ok(""));
    let key = format!("localhost:{}", second.port);
    rig.store.save(&key, &BTreeMap::new()).unwrap();
    let file = rig.file(&format!(
        "{TYPED_LOGIN}\n###\n# @name use\nPOST http://{key}/use\n\n{{{{login.response.body.$.echo}}}}\n"
    ));
    let result = rig.run(&file, "use").await;
    says(&result, "was not sent");
    says(&result, "for another host or port");
    says(&result, &key);
    assert_eq!(rig.carrier.paths(), ["/login"]);
    assert_eq!(second.connections(), 0);
}

#[tokio::test]
async fn basic_login_is_known_before_it_is_sent() {
    let token = STANDARD.encode("basic-user-1:basic-pass-1");
    let answer = serde_json::json!({ "v": token }).to_string();
    let rig = rig(
        "basic-early",
        &[
            (
                "localhost",
                &[("USER", "basic-user-1"), ("PASS", "basic-pass-1")],
            ),
            ("127.0.0.1", &[]),
        ],
        move |_| ok(&answer),
    );
    let file = rig.file(
        "# @name first\nGET http://127.0.0.1:PORT/first\n\n###\n# @name leak\nPOST http://127.0.0.1:PORT/leak\n\n{{first.response.body.$.v}}\n\n###\n# @name last\nPOST http://localhost:PORT/last\nAuthorization: Basic {{$dotenv USER}} {{$dotenv PASS}}\n\n{{leak.response.body.$.v}}\n",
    );
    let result = rig.run(&file, "last").await;
    says(&result, "`leak` (line 6) was not sent");
    assert_eq!(rig.carrier.paths(), ["/first"]);
    never(&result, &token);
    absent_from_saved(&rig, &token);
}

#[tokio::test]
async fn basic_login_with_a_reply_value_is_hidden_and_kept_to_its_host() {
    let token = STANDARD.encode("basic-user-2:typed-key-value");
    let rig = rig(
        "basic-reply",
        &[
            ("localhost", &[("KEY", "typed-key-value")]),
            ("127.0.0.1", &[]),
        ],
        |s: &Seen| match s.header("authorization") {
            Some(sent) => {
                let echo = sent.trim_start_matches("Basic ");
                ok(&serde_json::json!({ "echo": echo }).to_string())
            }
            None => ok(r#"{"user":"basic-user-2"}"#),
        },
    );
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\n\n###\n# @name use\nGET http://localhost:PORT/use\nAuthorization: Basic {{login.response.body.$.user}} {{$dotenv KEY}}\n\n###\n# @name steal\nPOST http://127.0.0.1:PORT/steal\n\n{{use.response.body.$.echo}}\n",
    );
    let result = rig.run(&file, "steal").await;
    says(&result, "`steal` (line 11) was not sent");
    let seen = rig.carrier.seen();
    assert_eq!(rig.carrier.paths(), ["/login", "/use"]);
    assert_eq!(
        seen[1].header("authorization"),
        Some(format!("Basic {token}").as_str())
    );
    never(&result, &token);
    absent_from_saved(&rig, &token);
}

fn echo(s: &Seen) -> String {
    let header = s.header("x-acct").unwrap_or_default();
    ok(&format!("echo {} {header} {}", s.path, s.body))
}

#[tokio::test]
async fn digit_value_joined_to_a_literal_digit_is_masked_as_one_run() {
    let rig = rig("joined", &[("localhost", &[("ACCT", "3333333333")])], echo);
    let file = rig.file(
        "# @name a\nPOST http://localhost:PORT/x/{{$dotenv ACCT}}0101\nX-Acct: {{$dotenv ACCT}}0101\nContent-Type: application/json\n\n{\"a\":\"{{$dotenv ACCT}}0101\"}\n",
    );
    let result = rig.run(&file, "a").await;
    let sent = &rig.carrier.seen()[0];
    assert_eq!(sent.path, "/x/33333333330101");
    assert_eq!(sent.header("x-acct"), Some("33333333330101"));
    assert_eq!(sent.body, "{\"a\":\"33333333330101\"}");
    let run = "99999999999999";
    says(&result, &format!("echo /x/{run} {run} {{\"a\":\"{run}\"}}"));
    never(&result, "3333333333");
    never(&result, "33330101");
    absent_from_saved(&rig, "3333333333");
    absent_from_saved(&rig, "33330101");
    says(&rig.saved_for("a")[0], &format!("/x/{run}"));
}

#[tokio::test]
async fn masked_digit_reply_value_joined_to_a_literal_digit_is_masked_as_one_run() {
    let rig = rig("joined-reply", LOCAL, |s: &Seen| {
        if s.path == "/login" {
            ok(r#"{"sessionId":"55555555"}"#)
        } else {
            echo(s)
        }
    });
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\n\n###\n# @name use\nGET http://localhost:PORT/use/{{login.response.body.$.sessionId}}7\nX-Acct: {{login.response.body.$.sessionId}}7\n",
    );
    let result = rig.run(&file, "use").await;
    let sent = &rig.carrier.seen()[1];
    assert_eq!(sent.path, "/use/555555557");
    assert_eq!(sent.header("x-acct"), Some("555555557"));
    says(&result, "echo /use/999999999 999999999");
    never(&result, "55555555");
    absent_from_saved(&rig, "55555555");
    says(&rig.saved_for("use")[0], "/use/999999999");
}

#[tokio::test]
async fn reference_to_a_parent_element_is_not_sent() {
    let rig = rig(
        "parent-ref",
        &[("localhost", &[("KEY", "12345678")])],
        |_| ok("<r><echo>12345678</echo><sid>00012345</sid></r>"),
    );
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\nX-Key: {{$dotenv KEY}}\n\n###\n# @name use\nGET http://localhost:PORT/use/{{login.response.body.//r}}\n",
    );
    let result = rig.run(&file, "use").await;
    says(&result, "was not sent");
    says(&result, "selects a value");
    assert_eq!(rig.carrier.paths(), ["/login"]);
    never(&result, "1234567800012345");
    absent_from_saved(&rig, "1234567800012345");
}

#[tokio::test]
async fn dot_segment_made_by_a_reply_value_is_not_sent() {
    let rig = rig("dot-segment", LOCAL, |_| {
        ok(r#"{"one":".","two":"..","none":"","v":"v1.2"}"#)
    });
    let file = |path: &str| {
        let path = path
            .replace("V(", "{{login.response.body.$.")
            .replace(')', "}}");
        rig.file(&format!(
            "# @name login\nGET http://localhost:PORT/login\n\n###\n# @name use\nGET http://localhost:PORT{path}\n"
        ))
    };
    for path in [
        "/a/V(two)/b",
        "/a/V(one)",
        "/a/.V(one)/b",
        "/a/V(one)%2E/b",
        "/a/V(one)V(one)?x=1",
        r"/a\V(two)\b",
        "/a/x/.V(none)",
        "/a/x/V(none)../b",
        "/a/.\tV(one)/b",
        "/a/V(one)%2\tE/b",
        "/a/x/V(two)\u{1f}",
    ] {
        let before = rig.carrier.paths().len();
        let result = rig.run(&file(path), "use").await;
        assert_eq!(rig.carrier.paths()[before..], ["/login"], "{path:?}");
        for want in ["was not sent", "`login`", "another page"] {
            says(&result, want);
        }
    }
    for (path, sent) in [
        ("/a/V(v)/b", "/a/v1.2/b"),
        ("/a/x?up=V(two)", "/a/x?up=.."),
        ("/a/../b/V(v)", "/b/v1.2"),
        ("/a/x.V(one)", "/a/x.."),
        ("/a/xV(none)/b", "/a/x/b"),
        ("/a/. V(one)/b", "/a/.%20./b"),
        ("/a\nX-V: V(two)", "/a"),
        ("/a\n\nV(two)", "/a"),
    ] {
        let before = rig.carrier.paths().len();
        says(&rig.run(&file(path), "use").await, "200 OK");
        assert_eq!(rig.carrier.paths()[before..], ["/login", sent], "{path:?}");
    }
}

#[tokio::test]
async fn digit_values_joined_to_each_other_are_masked_as_one_run() {
    let rig = rig(
        "joined-values",
        &[("localhost", &[("A", "1111"), ("B", "2222")])],
        echo,
    );
    let file = rig
        .file("# @name a\nGET http://localhost:PORT/x/7{{$dotenv A}}{{$dotenv B}}\nX-Acct: none\n");
    let result = rig.run(&file, "a").await;
    assert_eq!(rig.carrier.seen()[0].path, "/x/711112222");
    says(&result, "echo /x/999999999 none");
    never(&result, "711112222");
    absent_from_saved(&rig, "711112222");
}

#[tokio::test]
async fn result_cut_at_40000_chars_on_a_boundary() {
    let body = "é".repeat(60_000);
    let answer = body.clone();
    let rig = rig("cut", LOCAL, move |_| ok(&answer));
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\n");
    let result = rig.run(&file, "a").await;
    let (kept, note) = result.split_once("\n\n[Cut").unwrap();
    assert_eq!(kept.chars().count(), 40_000);
    let saved = rig.saved();
    says(note, &saved[0].0.display().to_string());
    says(&saved[0].1, &body);
}

#[tokio::test]
async fn secret_at_the_cut_boundary_leaves_no_prefix() {
    // Repeated every few characters, so one straddles character 40,000 however long the head is.
    let rig = rig(
        "boundary",
        &[("localhost", &[("KEY", "zq9-secret-value")])],
        |_| ok(&"<x>zq9-secret-value</x>".repeat(4000)),
    );
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\nX-Key: {{$dotenv KEY}}\n");
    let result = rig.run(&file, "a").await;
    says(&result, "[Cut at 40000");
    never(&result, "zq9");
}

#[tokio::test]
async fn long_base64_run_goes_to_its_own_file() {
    let long = "QUJD".repeat(2000);
    let answer = format!("<pdf>{long}</pdf>");
    let rig = rig("base64", LOCAL, move |_| ok(&answer));
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\n");
    rig.run(&file, "a").await;
    let saved = rig.saved();
    let json = saved
        .iter()
        .find(|(p, _)| p.extension().is_some_and(|e| e == "json"))
        .unwrap();
    never(&json.1, &long);
    let side = saved.iter().find(|(p, _)| *p != json.0).unwrap();
    assert_eq!(side.0.parent(), json.0.parent());
    assert_eq!(side.1, long);
    says(&json.1, side.0.file_name().unwrap().to_str().unwrap());
}

#[tokio::test(flavor = "multi_thread")]
async fn same_timestamp_does_not_overwrite() {
    // The carrier answers all of them at once, so their saves land in the same millisecond.
    const RUNS: usize = 12;
    let gate = Arc::new(Barrier::new(RUNS));
    let rig = rig("timestamp", LOCAL, move |_| {
        gate.wait();
        ok("answer")
    });
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\n");
    let runs: Vec<_> = (0..RUNS).map(|_| rig.start(&file, "a", false)).collect();
    for running in runs {
        says(&running.await.unwrap(), "answer");
    }
    assert_eq!(rig.saved_for("a").len(), RUNS);
}

#[tokio::test]
async fn deadline_before_send_says_call_again() {
    let rig = rig("deadline-page", &[], |_| ok("")).deadline(Duration::from_millis(300));
    let file = rig.file("# @name a\nGET http://localhost:PORT/a\n");
    says(&rig.run(&file, "a").await, CALL_AGAIN);
    assert_eq!(rig.carrier.connections(), 0);
}

#[tokio::test]
async fn deadline_after_send_says_it_may_have_completed() {
    let rig = rig("deadline-send", LOCAL, |s: &Seen| {
        if s.path.starts_with("/target") {
            std::thread::sleep(Duration::from_secs(3));
        }
        ok(r#"{"id":"seen"}"#)
    })
    .deadline(Duration::from_millis(700));
    let file = rig.file(
        "# @name login\nGET http://localhost:PORT/login\n\n###\n# @name target\nGET http://localhost:PORT/target/{{login.response.body.$.id}}\n",
    );
    let result = rig.run(&file, "target").await;
    says(&result, "login: received");
    says(&result, "target: in flight");
    says(&result, "may have completed");
    never(&result, CALL_AGAIN);
    assert_eq!(rig.saved_for("login").len(), 1);
}
