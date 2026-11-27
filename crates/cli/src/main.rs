use std::{
    io::{self, Write},
    path::PathBuf,
};

use axum::Router;
use clap::Parser;
use tokio::net::TcpListener;
use tower_http::services::ServeDir;

#[derive(Parser)]
#[command(about = "Serve a directory over HTTP")]
struct Cli {
    directory: PathBuf,
    #[arg(long, default_value = "0.0.0.0:8080")]
    bind: String,
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> io::Result<()> {
    let Cli { directory, bind } = Cli::parse();
    let directory = directory.canonicalize()?;
    let listener = TcpListener::bind(bind).await?;
    let address = listener.local_addr()?;
    writeln!(io::stdout(), "Serving {} at {address}", directory.display())?;
    axum::serve(
        listener,
        Router::new().fallback_service(ServeDir::new(directory)),
    )
    .await
}
