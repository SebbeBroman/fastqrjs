import { bench, run } from "mitata";
import QRCode from "qrcode";
import * as napi from "../napi/index.js";

const wasmModule = await import("../wasm/smol/index.js");
await wasmModule.default();
const wasm = wasmModule;

const testContent = "https://fastqrjs.com";

console.log("=== Small PNG (scale=1) Comparison ===\n");
console.log("scale=1 creates minimal 1-bit PNG (~29x29px for this content)\n");

// PNG Buffer comparison
bench("PNG buffer (scale=1) - qrcode (npm)", async () => {
  await QRCode.toBuffer(testContent, {
    type: "png",
    width: 29, // approximately scale=1
    margin: 1,
  });
});

bench("PNG buffer (scale=1) - NAPI (native)", () => {
  napi.generateQrPng(testContent, { scale: 1, quietZone: 1 });
});

bench("PNG buffer (scale=1) - WASM", () => {
  const opts = new wasm.PngOptions();
  opts.scale = 1;
  opts.quiet_zone = 1;
  wasm.generate_qr_png(testContent, opts);
});

// Data URI comparison
bench("Data URI (scale=1) - qrcode (npm)", async () => {
  await QRCode.toDataURL(testContent, {
    type: "image/png",
    width: 29,
    margin: 1,
  });
});

bench("Data URI (scale=1) - NAPI (native)", () => {
  napi.generateQrPngDataUri(testContent, { scale: 1, quietZone: 1 });
});

bench("Data URI (scale=1) - WASM", () => {
  const opts = new wasm.PngOptions();
  opts.scale = 1;
  opts.quiet_zone = 1;
  wasm.generate_qr_png_data_uri(testContent, opts);
});

await run();

console.log("\n=== Summary ===");
console.log("scale=1 uses optimized 1-bit PNG encoding (smallest possible)");
console.log("Data URI adds base64 encoding overhead (~33% size increase)");
