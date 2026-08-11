#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v cargo >/dev/null 2>&1; then
  RUSTUP_BIN="${RUSTUP_BIN:-$(command -v rustup || true)}"
  if [[ -z "$RUSTUP_BIN" || ! -x "$RUSTUP_BIN" ]]; then
    echo "cargo is missing. Install Rust through rustup first." >&2
    exit 1
  fi
  CARGO_BIN="$($RUSTUP_BIN which cargo --toolchain stable)"
  export PATH="$(dirname "$CARGO_BIN"):$PATH"
fi

cd "$ROOT_DIR/napi"
bun run build
