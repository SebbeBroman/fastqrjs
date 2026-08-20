import { bench, run } from "mitata";
import QRCode from "qrcode";
import * as napi from "../napi/index.js";

const wasmModule = await import("../wasm/smol/index.js");
await wasmModule.default();
const wasm = wasmModule;

const testContent = "https://fastqrjs.com";

console.log("=== PNG Scale Comparison (Optimized) ===\n");

// Scale 1
bench("PNG scale 1 - NAPI", () => {
  napi.generateQrPng(testContent, { scale: 1, quietZone: 4 });
});

bench("PNG scale 1 - WASM", () => {
  const opts = new wasm.PngOptions();
  opts.scale = 1;
  opts.quiet_zone = 4;
  wasm.generate_qr_png(testContent, opts);
});

bench("PNG scale 1 - qrcode", async () => {
  await QRCode.toBuffer(testContent, { type: "png", width: 29, margin: 1 });
});

// Scale 4
bench("PNG scale 4 - NAPI", () => {
  napi.generateQrPng(testContent, { scale: 4, quietZone: 4 });
});

bench("PNG scale 4 - WASM", () => {
  const opts = new wasm.PngOptions();
  opts.scale = 4;
  opts.quiet_zone = 4;
  wasm.generate_qr_png(testContent, opts);
});

bench("PNG scale 4 - qrcode", async () => {
  await QRCode.toBuffer(testContent, { type: "png", width: 116, margin: 4 });
});

// Scale 10
bench("PNG scale 10 - NAPI", () => {
  napi.generateQrPng(testContent, { scale: 10, quietZone: 4 });
});

bench("PNG scale 10 - WASM", () => {
  const opts = new wasm.PngOptions();
  opts.scale = 10;
  opts.quiet_zone = 4;
  wasm.generate_qr_png(testContent, opts);
});

bench("PNG scale 10 - qrcode", async () => {
  await QRCode.toBuffer(testContent, { type: "png", width: 290, margin: 4 });
});

// Scale 20
bench("PNG scale 20 - NAPI", () => {
  napi.generateQrPng(testContent, { scale: 20, quietZone: 4 });
});

bench("PNG scale 20 - WASM", () => {
  const opts = new wasm.PngOptions();
  opts.scale = 20;
  opts.quiet_zone = 4;
  wasm.generate_qr_png(testContent, opts);
});

bench("PNG scale 20 - qrcode", async () => {
  await QRCode.toBuffer(testContent, { type: "png", width: 580, margin: 4 });
});

await run();
