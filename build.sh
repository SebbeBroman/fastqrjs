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
echo "🔨 Building Rust workspace..."
cargo build --release

echo ""
echo "🔨 Building native bindings (NAPI-RS)..."
cd napi
if [ ! -d "node_modules" ]; then
    bun install
fi
bun run build
cd ..

echo ""
echo "🔨 Building WASM bindings..."
cd wasm
if [ ! -d "node_modules" ]; then
    bun install
fi
bun run build
cd ..

echo ""
echo "🔨 Building TypeScript..."
bun run build:ts

echo ""
echo "✅ Build complete!"
echo ""
echo "Structure:"
echo "  - fastqrjs          - Auto-detecting wrapper"
echo "  - fastqrjs/napi     - Native Node.js bindings"
echo "  - fastqrjs/wasm     - WebAssembly for browsers"
