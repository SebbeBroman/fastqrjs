import { bench, run } from "mitata";
import * as napi from "../napi/index.js";

// Import WASM - need to initialize it first
const wasmModule = await import("../wasm/index.js");
await wasmModule.default();
const wasm = wasmModule;

const testContent = "https://fastqrjs.com";

console.log("=== Benchmark: WASM vs NAPI ===\n");

// SVG generation comparison
bench("SVG - NAPI (native)", () => {
  napi.generateQrSvg(testContent);
});

bench("SVG - WASM", () => {
  const options = new wasm.QROptions();
  wasm.generate_qr_svg(testContent, options);
});

// Matrix generation comparison
bench("Matrix - NAPI (native)", () => {
  napi.generateQrMatrix(testContent);
});

bench("Matrix - WASM", () => {
  wasm.generate_qr_matrix(testContent);
});

// Data generation comparison
bench("Data - NAPI (native)", () => {
  napi.generateQrData(testContent);
});

bench("Data - WASM", () => {
  wasm.generate_qr_matrix(testContent);
});

// Unicode generation comparison
bench("Unicode - NAPI (native)", () => {
  napi.generateQrUnicode(testContent);
});

bench("Unicode - WASM", () => {
  wasm.generate_qr_unicode(testContent);
});

// PNG generation comparison (scale 10)
const pngOptions = { scale: 10, quietZone: 4 };

bench("PNG scale 10 - NAPI (native)", () => {
  napi.generateQrPng(testContent, pngOptions);
});

bench("PNG scale 10 - WASM", () => {
  const opts = new wasm.PngOptions();
  opts.scale = 10;
  opts.quietZone = 4;
  wasm.generate_qr_png(testContent, opts);
});

// PNG generation comparison (scale 1 - minimal PNG)
const pngScale1Options = { scale: 1, quietZone: 4 };

bench("PNG scale 1 (smol) - NAPI (native)", () => {
  napi.generateQrPng(testContent, pngScale1Options);
});

bench("PNG scale 1 (smol) - WASM", () => {
  const opts = new wasm.PngOptions();
  opts.scale = 1;
  opts.quietZone = 4;
  wasm.generate_qr_png(testContent, opts);
});

// Data URI generation comparison
bench("Data URI - NAPI (native)", () => {
  napi.generateQrPngDataUri(testContent, pngOptions);
});

bench("Data URI - WASM", () => {
  const opts = new wasm.PngOptions();
  opts.scale = 10;
  opts.quietZone = 4;
  wasm.generate_qr_png_data_uri(testContent, opts);
});

await run();

console.log("\n=== Summary ===");
console.log("NAPI: Native Node.js bindings (compiled Rust)");
console.log("WASM: WebAssembly bindings (runs in JS engine)");
console.log("\nNote: WASM initialization overhead is not included in benchmarks.");
