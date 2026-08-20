import { bench, run } from "mitata";
import QRCode from "qrcode";
import {
  generateQrSvg,
  generateQrPng,
  generateQrPngDataUri,
} from "../napi/index";

const testContent = "https://fastqrjs.com";

console.log("=== Benchmark: fastqrjs vs qrcode (npm) ===\n");

// qrcode npm package - toBuffer (PNG generation)
bench("qrcode (npm) - toBuffer", async () => {
  await QRCode.toBuffer(testContent, {
    type: "png",
    width: 200,
    margin: 4,
  });
});

// Match qrcode's ~200px canvas. `scale: 20` is not 200px — with quiet
// zone 4 it is 660px (version-2 modules + margin, times 20).
bench("fastqrjs (native) - generateQrPng", () => {
  generateQrPng(testContent, { width: 200, quietZone: 4 });
});

// qrcode npm package - toString (SVG generation)
bench("qrcode (npm) - toString (SVG)", async () => {
  await QRCode.toString(testContent, {
    type: "svg",
    width: 200,
    margin: 4,
  });
});

// fastqrjs native - SVG generation
bench("fastqrjs (native) - generateQrSvg", () => {
  generateQrSvg(testContent, { margin: 4 });
});

// qrcode npm package - toDataURL (base64 data URI)
bench("qrcode (npm) - toDataURL", async () => {
  await QRCode.toDataURL(testContent, {
    type: "image/png",
    width: 200,
    margin: 4,
  });
});

// fastqrjs native - data URI generation
bench("fastqrjs (native) - generateQrPngDataUri", () => {
  generateQrPngDataUri(testContent, { width: 200, quietZone: 4 });
});

await run();

console.log("\n=== Summary ===");
console.log("fastqrjs uses Rust native bindings for maximum performance.");
console.log("qrcode is a pure JavaScript implementation.");
