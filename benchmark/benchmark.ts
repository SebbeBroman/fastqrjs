import { bench, run } from "mitata";
import {
  generateQrSvg,
  generateQrPng,
  generateQrPngDataUri,
  generateQrMatrix,
  generateQrData,
  generateQrUnicode,
} from "../napi/index";

const testContent = "https://fastqrjs.com";

  generateQrSvg("https://fastqrjs.com/some/path?query=value");
});

bench("generateQrSvg - long content", () => {
  generateQrSvg(
    "https://fastqrjs.com/very/long/path/with/many/segments?param1=value1&param2=value2&param3=value3#hash"
  );
});

// Matrix generation
bench("generateQrMatrix (native)", () => {
  generateQrMatrix(testContent);
});

// Data generation
bench("generateQrData (native)", () => {
  generateQrData(testContent);
});

// Unicode generation
bench("generateQrUnicode (native)", () => {
  generateQrUnicode(testContent);
});

// PNG generation with different scales
bench("generateQrPng - scale 10 (native)", () => {
  generateQrPng(testContent, { scale: 10 });
});

bench("generateQrPng - scale 20 (native)", () => {
  generateQrPng(testContent, { scale: 20 });
});

bench("generateQrPng - scale 50 (native)", () => {
  generateQrPng(testContent, { scale: 50 });
});

// Data URI generation
bench("generateQrPngDataUri (native)", () => {
  generateQrPngDataUri(testContent);
});

// Colored PNG generation benchmarks
bench("generateQrPng - colored RGB scale 10", () => {
  generateQrPng(testContent, {
    scale: 10,
    color: { dark: "#FF0000", light: "#FFFFFF" },
  });
});

bench("generateQrPng - colored RGB scale 20", () => {
  generateQrPng(testContent, {
    scale: 20,
    color: { dark: "#FF0000", light: "#FFFFFF" },
  });
});

bench("generateQrPng - 1-bit B/W scale 1 (fastest)", () => {
  generateQrPng(testContent, { scale: 1 });
});

bench("generateQrPng - colored RGB scale 1", () => {
  generateQrPng(testContent, {
    scale: 1,
    color: { dark: "#FF0000", light: "#FFFFFF" },
  });
});

bench("generateQrPng - grayscale scale 10", () => {
  generateQrPng(testContent, { scale: 10 });
});

await run();
