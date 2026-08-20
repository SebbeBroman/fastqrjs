import { bench, run } from "mitata";
import * as napi from "../napi/index.js";

const wasmFull = await import("../wasm/full/index.js");
await wasmFull.default();

const wasmSmol = await import("../wasm/smol/index.js");
await wasmSmol.default();

const testContent = "https://fastqrjs.com";

console.log("=== Benchmark: WASM vs NAPI ===\n");

bench("SVG - NAPI (native)", () => {
  napi.generateQrSvg(testContent);
});

bench("SVG - WASM", () => {
  const options = new wasmFull.QROptions();
  wasmFull.generate_qr_svg(testContent, options);
});

bench("Styled SVG (square) - NAPI (native)", () => {
  napi.generateQrStyledSvg(testContent, { dotsType: "square" });
});

bench("Styled SVG (square) - WASM", () => {
  const options = new wasmFull.StyledQROptions();
  options.dots_type = "square";
  wasmFull.generate_qr_styled_svg(testContent, options);
});

bench("Matrix - NAPI (native)", () => {
  napi.generateQrMatrix(testContent);
});

bench("Matrix - WASM", () => {
  wasmFull.generate_qr_matrix(testContent);
});

bench("Data (flat array) - NAPI (native)", () => {
  napi.generateQrMatrix(testContent).flat();
});

bench("Data (flat array) - WASM", () => {
  wasmFull.generate_qr_matrix(testContent).flat();
});

bench("Unicode - NAPI (native)", () => {
  napi.generateQrUnicode(testContent);
});

bench("Unicode - WASM", () => {
  wasmFull.generate_qr_unicode(testContent);
});

const pngOptions = { scale: 10, quietZone: 4 };

bench("PNG scale 10 - NAPI (native)", () => {
  napi.generateQrPng(testContent, pngOptions);
});

bench("PNG scale 10 - WASM", () => {
  const opts = new wasmSmol.PngOptions();
  opts.scale = 10;
  opts.quiet_zone = 4;
  wasmSmol.generate_qr_png(testContent, opts);
});

const pngScale1Options = { scale: 1, quietZone: 4 };

bench("PNG scale 1 (smol) - NAPI (native)", () => {
  napi.generateQrPng(testContent, pngScale1Options);
});

bench("PNG scale 1 (smol) - WASM", () => {
  const opts = new wasmSmol.PngOptions();
  opts.scale = 1;
  opts.quiet_zone = 4;
  wasmSmol.generate_qr_png(testContent, opts);
});

bench("Data URI - NAPI (native)", () => {
  napi.generateQrPngDataUri(testContent, pngOptions);
});

bench("Data URI - WASM", () => {
  const opts = new wasmSmol.PngOptions();
  opts.scale = 10;
  opts.quiet_zone = 4;
  wasmSmol.generate_qr_png_data_uri(testContent, opts);
});

await run();

console.log("\n=== Summary ===");
console.log("NAPI: Native Node.js bindings (compiled Rust)");
console.log("WASM: WebAssembly bindings (runs in JS engine)");
console.log(
  "\nNote: WASM initialization overhead is not included in benchmarks.",
);
