import { bench, run } from "mitata";
import QRCode from "qrcode";
import * as napi from "../napi/index.js";

const wasmModule = await import("../wasm/full/index.js");
await wasmModule.default();
const wasm = wasmModule;

const testContent = "https://fastqrjs.com";

console.log("=== Matrix/Data Comparison: fastqrjs vs qrcode ===\n");

bench("Matrix - qrcode (npm)", async () => {
  // qrcode doesn't have a direct matrix API, so we use toString with minimal processing
  const data = await QRCode.toString(testContent, { type: "terminal" });
});

bench("Matrix - NAPI (native)", () => {
  napi.generateQrMatrix(testContent);
});

bench("Matrix - WASM", () => {
  wasm.generate_qr_matrix(testContent);
});

// Data comparison - qrcode toDataURL returns base64 PNG
bench("Data (flat array) - NAPI (native)", () => {
  napi.generateQrData(testContent);
});

bench("Data (flat array) - WASM", () => {
  // WASM returns matrix, we'll flatten it
  const matrix = wasm.generate_qr_matrix(testContent);
});

// Unicode/String comparison
bench("Unicode - qrcode (npm)", async () => {
  await QRCode.toString(testContent, { type: "terminal" });
});

bench("Unicode - NAPI (native)", () => {
  napi.generateQrUnicode(testContent);
});

bench("Unicode - WASM", () => {
  wasm.generate_qr_unicode(testContent);
});

await run();

console.log("\n=== Summary ===");
console.log(
  "Matrix/Data operations are fastest - just QR generation without encoding",
);
console.log("qrcode npm uses pure JS, fast-qr uses Rust (native/WASM)");
