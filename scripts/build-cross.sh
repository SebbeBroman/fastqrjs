#!/usr/bin/env bash
# Build the native bindings published as optional packages.
#
# macOS arm64 builds natively. Linux glibc targets require either:
#   - `cross` (Docker-based): https://github.com/cross-rs/cross
#   - Or a proper cross-compilation toolchain (e.g. zig, LLVM-MinGW)
#
# Usage: ./scripts/build-cross.sh [all|darwin|linux]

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
fi

if [[ "$FILTER" == "all" || "$FILTER" == "linux" ]]; then
  echo "=== Linux ==="
  build_target "x86_64-unknown-linux-gnu" "--zig"
  build_target "aarch64-unknown-linux-gnu" "--zig"
fi

echo ""
echo "Done. Built .node files are in napi/"
