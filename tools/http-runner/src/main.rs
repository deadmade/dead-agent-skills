use http_runner::tools::Server;
use rmcp::{ServiceExt, transport::stdio};

// Requests mostly wait on the network; two workers keep one slow decode from stalling the rest.
#[tokio::main(worker_threads = 2)]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    if std::env::args().nth(1).is_some_and(|a| a == "--version") {
        #[expect(
            clippy::print_stdout,
            reason = "--version answers before stdout becomes the MCP channel"
        )]
        {
            println!("http-runner {}", env!("CARGO_PKG_VERSION"));
        }
        return Ok(());
    }
    let _ = rustls::crypto::aws_lc_rs::default_provider().install_default();
    Server::new()?.serve(stdio()).await?.waiting().await?;
    Ok(())
}
