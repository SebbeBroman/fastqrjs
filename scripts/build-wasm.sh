#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WASM_DIR="$ROOT_DIR/wasm"
WASM_PACK_BIN="${WASM_PACK_BIN:-$ROOT_DIR/node_modules/.bin/wasm-pack}"
WASM_OPT_BIN="${WASM_OPT_BIN:-$ROOT_DIR/node_modules/.bin/wasm-opt}"
RUSTUP_BIN="${RUSTUP_BIN:-$(command -v rustup || true)}"
WASM_RUST_TOOLCHAIN="${WASM_RUST_TOOLCHAIN:-nightly-2026-03-12}"

if [[ ! -x "$WASM_PACK_BIN" ]]; then
  echo "wasm-pack is missing. Run 'bun install' first." >&2
  exit 1
fi

if [[ ! -x "$WASM_OPT_BIN" ]]; then
  echo "wasm-opt is missing. Run 'bun install' first." >&2
  exit 1
fi

if [[ -z "$RUSTUP_BIN" || ! -x "$RUSTUP_BIN" ]]; then
  echo "rustup is required to build the optimized WASM artifacts." >&2
  exit 1
fi

CARGO_BIN="$($RUSTUP_BIN which cargo --toolchain "$WASM_RUST_TOOLCHAIN")"
export PATH="$(dirname "$CARGO_BIN"):$PATH"
export RUSTUP_TOOLCHAIN="$WASM_RUST_TOOLCHAIN"

export CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUSTFLAGS="${CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUSTFLAGS:+$CARGO_TARGET_WASM32_UNKNOWN_UNKNOWN_RUSTFLAGS }-Zunstable-options -Cpanic=immediate-abort"
export CARGO_PROFILE_RELEASE_OPT_LEVEL="z"
export CARGO_PROFILE_RELEASE_CODEGEN_UNITS="1"

build_variant() {
  local variant="$1"
  local features="$2"
  local pkg_dir="$WASM_DIR/pkg/$variant"
  local output_dir="$WASM_DIR/$variant"

  echo "Building $variant WASM ($features)..."
  "$WASM_PACK_BIN" build "$WASM_DIR" \
    --target web \
    --release \
    --out-dir "$pkg_dir" \
    --out-name fast_qr_wasm \
    -- \
    --no-default-features \
    --features "$features" \
    -Z build-std=std,panic_abort

  "$WASM_OPT_BIN" \
    --all-features \
    -Oz \
    -o "$pkg_dir/fast_qr_wasm_bg.wasm" \
    "$pkg_dir/fast_qr_wasm_bg.wasm"

  mkdir -p "$output_dir"
  cp "$pkg_dir/fast_qr_wasm.js" "$output_dir/index.js"
  cp "$pkg_dir/fast_qr_wasm.d.ts" "$output_dir/index.d.ts"
  cp "$pkg_dir/fast_qr_wasm_bg.wasm" "$output_dir/fast_qr_wasm_bg.wasm"
}

build_variant smol smol
build_variant full full

echo "WASM builds complete:"
wc -c \
  "$WASM_DIR/smol/fast_qr_wasm_bg.wasm" \
  "$WASM_DIR/full/fast_qr_wasm_bg.wasm"
