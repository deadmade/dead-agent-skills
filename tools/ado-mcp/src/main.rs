use ado_mcp::{Config, Server};
use rmcp::{ServiceExt, transport::stdio};

// Every tool waits on the server: one thread serves them all.
#[tokio::main(flavor = "current_thread")]
async fn main() -> anyhow::Result<()> {
    if std::env::args().nth(1).is_some_and(|a| a == "--version") {
        #[expect(
            clippy::print_stdout,
            reason = "--version answers before stdout becomes the MCP channel"
        )]
        {
            println!("ado-mcp {}", env!("CARGO_PKG_VERSION"));
        }
        return Ok(());
    }
    let cfg = Config::from_env()?;
    Server::new(cfg)?.serve(stdio()).await?.waiting().await?;
    Ok(())
}
