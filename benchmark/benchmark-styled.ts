import { bench, run } from "mitata";
import { generateQrStyledSvg } from "../napi/index";

const testContent = "https://fastqrjs.com";
const gradientStops = JSON.stringify([
  [0, "#0c0e12"],
  [1, "#d4ff4a"],
]);

bench("styled - square", () => {
  generateQrStyledSvg(testContent, { dotsType: "square" });
});

bench("styled - rounded", () => {
  generateQrStyledSvg(testContent, { dotsType: "rounded" });
});

bench("styled - circular", () => {
  generateQrStyledSvg(testContent, { dotsType: "dots" });
});

bench("styled - square-rounded", () => {
  generateQrStyledSvg(testContent, { dotsType: "square-rounded" });
});

bench("styled - gradients", () => {
  generateQrStyledSvg(testContent, {
    dotsType: "square",
    dotsGradientType: "linear",
    dotsGradientStops: gradientStops,
  });
});

bench("styled - medium content", () => {
  generateQrStyledSvg("https://fastqrjs.com/some/path?query=value", {
    dotsType: "square-rounded",
  });
});

bench("styled - long content", () => {
  generateQrStyledSvg(
    "https://fastqrjs.com/very/long/path/with/many/segments?param1=value1&param2=value2&param3=value3#hash",
    { dotsType: "square-rounded" },
  );
});

await run();
