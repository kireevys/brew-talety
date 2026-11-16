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
