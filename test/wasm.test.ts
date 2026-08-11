import { describe, expect, it } from "bun:test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(import.meta.dir, "..");

async function initialize(variant: "smol" | "full") {
  const mod = await import(`../wasm/${variant}/index.js`);
  const bytes = await readFile(
    join(root, "wasm", variant, "fast_qr_wasm_bg.wasm"),
  );
  await mod.default({ module_or_path: bytes });
  return mod;
}

describe("feature-specific WASM builds", () => {
  it("smol contains PNG, matrix, and Unicode but no SVG renderer", async () => {
    const wasm = await initialize("smol");
    const png = wasm.generate_qr_png("smol", new wasm.PngOptions());

    expect(png[0]).toBe(0x89);
    expect(wasm.generate_qr_matrix("smol").length).toBeGreaterThan(0);
    expect(wasm.generate_qr_unicode("smol").length).toBeGreaterThan(0);
    expect(wasm.generate_qr_svg).toBeUndefined();
    expect(wasm.generate_qr_styled_svg).toBeUndefined();
  });

  it("full contains basic and styled SVG without the PNG encoder", async () => {
    const wasm = await initialize("full");
    const basic = wasm.generate_qr_svg("full", new wasm.QROptions());
    const styled = wasm.generate_qr_styled_svg(
      "full",
      new wasm.StyledQROptions(),
    );

    expect(basic).toContain("<svg");
    expect(styled).toContain("<svg");
    expect(wasm.generate_qr_png).toBeUndefined();
    expect(wasm.PngOptions).toBeUndefined();
  });
});
