# Contributing to fast-qr-js

## Requirements

- Node.js 14+
- Bun 1.x
- Rust 1.70+
- `wasm-pack` (for WASM builds)
- `@napi-rs/cli` (installed via `bun install`)

## Setup

```bash
bun install
./build.sh   # builds Rust, NAPI bindings, WASM, and TypeScript
```

## Project Structure

```
fast-qr-js/
├── src/              # TypeScript wrapper (auto-detects native vs WASM)
├── napi/             # NAPI-RS native Node.js bindings
│   └── src/lib.rs    # Rust source for native bindings
├── wasm/             # WebAssembly bindings
│   └── src/lib.rs    # Rust source for WASM
├── fast-qr-core/     # Shared Rust core (PNG encoder, SVG generator)
├── test/             # Tests
├── benchmark/        # Benchmarks
└── scripts/          # Build helpers
```

## Building

```bash
bun run build:ts      # TypeScript only
bun run build:native  # NAPI native binding (current platform)
bun run build:wasm    # WebAssembly
bun run build:cross   # Native bindings for all common targets
```

## Testing

```bash
bun test
```

## Cross-Platform Native Binaries

To build `.node` binaries for Linux or Windows from macOS, you need a cross-compilation toolchain. The `build:cross` script attempts each target and reports failures:

```bash
bun run build:cross linux    # requires cross (https://github.com/cross-rs/cross) or zig
bun run build:cross windows  # requires LLVM-MinGW or cross
bun run build:cross darwin   # builds natively on macOS
```
