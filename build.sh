#!/usr/bin/env bash
set -e

echo "🚀 Building fastqrjs..."

# Check if bun is available
if ! command -v bun &> /dev/null; then
    echo "❌ bun is not installed. Please install bun first:"
    echo "   curl -fsSL https://bun.sh/install | bash"
    exit 1
fi

echo "📦 Installing dependencies..."
bun install

echo ""
echo "🔨 Building native bindings (NAPI-RS)..."
bun run build:native

echo ""
echo "🔨 Building WASM bindings..."
bun run build:wasm

echo ""
echo "🔨 Building TypeScript..."
bun run build:ts

echo ""
echo "✅ Build complete!"
echo ""
echo "Structure:"
echo "  - fastqrjs           - Complete conditional API"
echo "  - fastqrjs/smol      - Compact PNG/data conditional API"
echo "  - fastqrjs/napi      - Direct native Node.js bindings"
echo "  - fastqrjs/wasm/full - Complete raw WebAssembly bindings"
echo "  - fastqrjs/wasm/smol - Compact raw WebAssembly bindings"
