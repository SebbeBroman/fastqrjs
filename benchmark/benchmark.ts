import { bench, run } from "mitata";
import {
  generateQrSvg,
  generateQrPng,
  generateQrPngDataUri,
  generateQrMatrix,
  generateQrUnicode,
} from "../napi/index";

const testContent = "https://fastqrjs.com";

bench("generateQrSvg", () => {
  generateQrSvg(testContent);
});

bench("generateQrSvg - medium content", () => {
  generateQrSvg("https://fastqrjs.com/some/path?query=value");
});

bench("generateQrSvg - long content", () => {
  generateQrSvg(
    "https://fastqrjs.com/very/long/path/with/many/segments?param1=value1&param2=value2&param3=value3#hash",
  );
});

bench("generateQrSvg - rounded shape", () => {
  generateQrSvg(testContent, { shape: "rounded" });
});

bench("generateQrSvg - colored", () => {
  generateQrSvg(testContent, { colorDark: "#FF0000", colorLight: "#FFFFFF" });
});

bench("generateQrMatrix (native)", () => {
  generateQrMatrix(testContent);
});

bench("generateQrData (native)", () => {
  generateQrMatrix(testContent).flat();
});

bench("generateQrUnicode (native)", () => {
  generateQrUnicode(testContent);
});

bench("generateQrPng - scale 10 (native)", () => {
  generateQrPng(testContent, { scale: 10 });
});

bench("generateQrPng - scale 20 (native)", () => {
  generateQrPng(testContent, { scale: 20 });
});

bench("generateQrPng - scale 50 (native)", () => {
  generateQrPng(testContent, { scale: 50 });
});

bench("generateQrPngDataUri (native)", () => {
  generateQrPngDataUri(testContent);
});

bench("generateQrPng - colored RGB scale 10", () => {
  generateQrPng(testContent, {
    scale: 10,
    colorDark: "#FF0000",
    colorLight: "#FFFFFF",
  });
});

bench("generateQrPng - colored RGB scale 20", () => {
  generateQrPng(testContent, {
    scale: 20,
    colorDark: "#FF0000",
    colorLight: "#FFFFFF",
  });
});

bench("generateQrPng - 1-bit B/W scale 1 (fastest)", () => {
  generateQrPng(testContent, { scale: 1 });
});

bench("generateQrPng - colored RGB scale 1", () => {
  generateQrPng(testContent, {
    scale: 1,
    colorDark: "#FF0000",
    colorLight: "#FFFFFF",
  });
});

bench("generateQrPng - grayscale scale 10", () => {
  generateQrPng(testContent, { scale: 10 });
});

await run();
