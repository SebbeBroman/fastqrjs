#!/usr/bin/env bash
# Build native bindings for common targets.
#
# macOS targets build natively. Linux and Windows targets require either:
#   - `cross` (Docker-based): https://github.com/cross-rs/cross
#   - Or a proper cross-compilation toolchain (e.g. zig, LLVM-MinGW)
#
# Usage:
#   ./scripts/build-cross.sh              # all targets
#   ./scripts/build-cross.sh darwin       # macOS only
#   ./scripts/build-cross.sh linux        # Linux only (requires cross or zig)
#   ./scripts/build-cross.sh windows      # Windows only (requires cross or LLVM-MinGW)

set -e

FILTER="${1:-all}"

build_target() {
  local target="$1"
  local extra_flags="${2:-}"
  echo "→ Building $target..."
  (cd napi && napi build --platform --release --target "$target" $extra_flags) \
    && echo "  ✓ $target" \
    || echo "  ✗ $target FAILED (cross-compilation toolchain may be missing)"
}

if [[ "$FILTER" == "all" || "$FILTER" == "darwin" ]]; then
  echo "=== macOS ==="
  build_target "aarch64-apple-darwin"
  build_target "x86_64-apple-darwin"
fi

if [[ "$FILTER" == "all" || "$FILTER" == "linux" ]]; then
  echo "=== Linux ==="
  build_target "x86_64-unknown-linux-gnu" "--zig"
  build_target "x86_64-unknown-linux-musl" "--zig"
  build_target "aarch64-unknown-linux-gnu" "--zig"
  build_target "aarch64-unknown-linux-musl" "--zig"
fi

if [[ "$FILTER" == "all" || "$FILTER" == "windows" ]]; then
  echo "=== Windows ==="
  build_target "x86_64-pc-windows-msvc"
fi

echo ""
echo "Done. Built .node files are in napi/"
