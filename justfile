default:
    @just --list

# Run all core scenarios.
test:
    cargo test-all

# Check the core with workspace lint policy.
lint:
    cargo lint

# Check formatting with nightly rustfmt.
fmt-check:
    cargo +nightly fmt --all --check

# Check the core.
check-core:
    cargo check-core

demo *args: demo-build && (demo-serve args)

demo-serve *args:
    cargo run -p brew-talety-cli --locked -- playground/dist {{args}}

demo-mobile port="8080": (demo "--bind" ("0.0.0.0:" + port))

demo-wasm:
    cargo build --locked --profile wasm --target-dir target --target wasm32-unknown-unknown -p brew-talety-playground

demo-build: demo-wasm
    rm -rf playground/dist
    mkdir -p playground/dist
    cp -R playground/web/public/. playground/dist/
    cp playground/web/index.html playground/dist/
    npm --prefix playground ci --no-audit --no-fund
    npm --prefix playground run build
    cp target/wasm32-unknown-unknown/wasm/brew_talety_playground.wasm playground/dist/core.wasm

demo-pack: demo-build
    npm --prefix playground run pack

js-check:
    biome check playground/web

js-fix:
    biome check --write playground/web
