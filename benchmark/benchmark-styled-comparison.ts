import { bench, group, run } from "mitata";
import { QRCodeCanvas } from "@loskir/styled-qr-code-node";
import { generateQrStyledSvg } from "../napi/index.js";

const wasmModule = await import("../wasm/full/index.js");
await wasmModule.default();
const wasm = wasmModule;

const testContent = "https://fastqrjs.com/benchmark-test-data";
const gradientStops = JSON.stringify([
  [0, "#000000"],
  [1, "#444444"],
]);

function wasmStyled(dotsType: string, withGradient = false) {
  const options = new wasm.StyledQROptions();
  options.dots_type = dotsType;
  if (withGradient) {
    options.dots_gradient_type = "linear";
    options.dots_gradient_stops = gradientStops;
  }
  return () => wasm.generate_qr_styled_svg(testContent, options);
}

console.log("=== Styled SVG: fastqrjs vs styled-qr-code-node ===\n");

group("square dots", () => {
  bench("NAPI", () => {
    generateQrStyledSvg(testContent, { dotsType: "square" });
  });
  bench("WASM", wasmStyled("square"));
  bench("styled-qr-code-node", async () => {
    const qr = new QRCodeCanvas({
      data: testContent,
      dotsOptions: { type: "square", color: "#000000" },
    });
    await qr.toDataUrl("svg");
  });
});

group("rounded dots", () => {
  bench("NAPI", () => {
    generateQrStyledSvg(testContent, { dotsType: "rounded" });
  });
  bench("WASM", wasmStyled("rounded"));
  bench("styled-qr-code-node", async () => {
    const qr = new QRCodeCanvas({
      data: testContent,
      dotsOptions: { type: "rounded", color: "#000000" },
    });
    await qr.toDataUrl("svg");
  });
});

group("circular dots", () => {
  bench("NAPI", () => {
    generateQrStyledSvg(testContent, { dotsType: "dots" });
  });
  bench("WASM", wasmStyled("dots"));
  bench("styled-qr-code-node", async () => {
    const qr = new QRCodeCanvas({
      data: testContent,
      dotsOptions: { type: "dots", color: "#000000" },
    });
    await qr.toDataUrl("svg");
  });
});

group("gradients", () => {
  bench("NAPI", () => {
    generateQrStyledSvg(testContent, {
      dotsType: "square",
      dotsGradientType: "linear",
      dotsGradientStops: gradientStops,
    });
  });
  bench("WASM", wasmStyled("square", true));
  bench("styled-qr-code-node", async () => {
    const qr = new QRCodeCanvas({
      data: testContent,
      dotsOptions: {
        type: "square",
        gradient: {
          type: "linear",
          colorStops: [
            { offset: 0, color: "#000000" },
            { offset: 1, color: "#444444" },
          ],
        },
      },
    });
    await qr.toDataUrl("svg");
  });
});

await run();

console.log("\n=== Summary ===");
console.log("NAPI: Native Node.js bindings (compiled Rust) - fastest");
console.log("WASM: WebAssembly bindings - good performance, portable");
console.log(
  "styled-qr-code-node: Pure Node.js implementation - most feature-rich",
);
console.log("\nWASM initialization overhead is not included in benchmarks.");
