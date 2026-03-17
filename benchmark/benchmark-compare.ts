import { bench, run } from "mitata";
import QRCode from "qrcode";
import { generateQrSvg, generateQrPng, generateQrPngDataUri } from "../napi/index";

const testContent = "https://fastqrjs.com";

console.log("=== Benchmark: fast-qr-js vs qrcode (npm) ===\n");

// qrcode npm package - toBuffer (PNG generation)
bench("qrcode (npm) - toBuffer", async () => {
  await QRCode.toBuffer(testContent, {
    type: "png",
    width: 200,
    margin: 4,
  });
});

// fast-qr-js native - PNG generation (scale ~20 for ~200px)
bench("fast-qr-js (native) - generateQrPng", () => {
  generateQrPng(testContent, { scale: 20, quietZone: 4 });
});

// qrcode npm package - toString (SVG generation)
bench("qrcode (npm) - toString (SVG)", async () => {
  await QRCode.toString(testContent, {
    type: "svg",
    width: 200,
    margin: 4,
  });
});

// fast-qr-js native - SVG generation
bench("fast-qr-js (native) - generateQrSvg", () => {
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

// fast-qr-js native - data URI generation
bench("fast-qr-js (native) - generateQrPngDataUri", () => {
  generateQrPngDataUri(testContent, { scale: 20, quietZone: 4 });
});

await run();

console.log("\n=== Summary ===");
console.log("fast-qr-js uses Rust native bindings for maximum performance.");
console.log("qrcode is a pure JavaScript implementation.");
