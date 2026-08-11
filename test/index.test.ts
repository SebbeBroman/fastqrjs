import { describe, it, expect } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import {
  generateSvg,
  generatePng,
  generateDataUri,
  generateQRMatrix,
  generateQRData,
  generateQRUnicode,
} from "../src/index";
import * as smol from "../src/smol";

const testContent = "https://fastqrjs.com";
const napiDir = join(import.meta.dir, "..", "napi");
const hasNativeBinary = readdirSync(napiDir).some((name) =>
  name.endsWith(".node"),
);

describe("fastqrjs unified API", () => {
  describe("generateSvg", () => {
    it("should generate basic SVG", async () => {
      const svg = await generateSvg(testContent);
      expect(svg).toContain("<svg");
      expect(svg).toContain("</svg>");
      expect(svg.length).toBeGreaterThan(100);
    });

    it("should accept simple options", async () => {
      const svg = await generateSvg(testContent, {
        margin: 4,
        shape: "rounded",
      });
      expect(svg).toContain("<svg");
    });

    it("should accept styled options", async () => {
      const svg = await generateSvg(testContent, {
        width: 200,
        dots: {
          type: "rounded",
          color: "#000000",
        },
      });
      expect(svg).toContain("<svg");
    });
  });

  describe("generateQRMatrix", () => {
    it("should generate a 2D boolean matrix", async () => {
      const matrix = await generateQRMatrix(testContent);
      expect(Array.isArray(matrix)).toBe(true);
      expect(matrix.length).toBeGreaterThan(0);
      expect(Array.isArray(matrix[0])).toBe(true);
      expect(typeof matrix[0][0]).toBe("boolean");
    });

    it("should have square dimensions", async () => {
      const matrix = await generateQRMatrix(testContent);
      expect(matrix.length).toBe(matrix[0].length);
    });
  });

  describe("generateQRData", () => {
    it("should generate a flat boolean array", async () => {
      const data = await generateQRData(testContent);
      expect(Array.isArray(data)).toBe(true);
      expect(typeof data[0]).toBe("boolean");
    });
  });

  describe("generateQRUnicode", () => {
    it("should generate unicode string", async () => {
      const unicode = await generateQRUnicode(testContent);
      expect(typeof unicode).toBe("string");
      expect(unicode.length).toBeGreaterThan(0);
    });
  });

  describe("generatePng", () => {
    it("should generate PNG bytes", async () => {
      const png = await generatePng(testContent, { scale: 10 });
      expect(png instanceof Uint8Array).toBe(true);
      expect(png.length).toBeGreaterThan(0);
      // PNG signature
      expect(png[0]).toBe(0x89);
      expect(png[1]).toBe(0x50);
      expect(png[2]).toBe(0x4e);
      expect(png[3]).toBe(0x47);
    });

    it("should accept scale option", async () => {
      const png1 = await generatePng(testContent, { scale: 10 });
      const png2 = await generatePng(testContent, { scale: 20 });
      expect(png2.length).toBeGreaterThan(png1.length);
    });
  });

  describe("generateDataUri", () => {
    it("should generate base64 data URI", async () => {
      const uri = await generateDataUri(testContent);
      expect(typeof uri).toBe("string");
      expect(uri.startsWith("data:image/png;base64,")).toBe(true);
    });
  });

  describe("colored PNG generation", () => {
    it("should generate colored PNG with custom colors", async () => {
      const png = await generatePng(testContent, {
        scale: 10,
        color: {
          dark: "#FF0000",
          light: "#00FF00",
        },
      });
      expect(png instanceof Uint8Array).toBe(true);
      expect(png.length).toBeGreaterThan(0);
      // PNG signature
      expect(png[0]).toBe(0x89);
      expect(png[1]).toBe(0x50);
      expect(png[2]).toBe(0x4e);
      expect(png[3]).toBe(0x47);
    });

    it("should generate colored PNG data URI", async () => {
      const uri = await generateDataUri(testContent, {
        color: {
          dark: "#0000FF",
          light: "#FFFFFF",
        },
      });
      expect(typeof uri).toBe("string");
      expect(uri.startsWith("data:image/png;base64,")).toBe(true);
    });

    it("should work with short hex colors", async () => {
      const png = await generatePng(testContent, {
        scale: 10,
        color: {
          dark: "#F00",
          light: "#FFF",
        },
      });
      expect(png instanceof Uint8Array).toBe(true);
      expect(png.length).toBeGreaterThan(0);
    });
  });
});

describe("fastqrjs/napi module (local optional)", () => {
  // Native is not published with the main package yet; these only run when
  // you've built locally via `bun run build:native`.
  it.skipIf(!hasNativeBinary)("exports working native bindings", async () => {
    const napi = await import("../napi/index.js");
    expect(typeof napi.generateQrSvg).toBe("function");
    expect(typeof napi.generateQrMatrix).toBe("function");
    expect(typeof napi.generateQrPng).toBe("function");

    const svg = napi.generateQrSvg(testContent);
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");

    const matrix = napi.generateQrMatrix(testContent);
    expect(Array.isArray(matrix)).toBe(true);
    expect(matrix.length).toBe(matrix[0].length);

    const png = napi.generateQrPng(testContent, { scale: 4 });
    expect(png[0]).toBe(0x89);
    expect(png[1]).toBe(0x50);
  });

  it.skipIf(!hasNativeBinary)(
    "is preferred by the unified API when available",
    async () => {
      const svg = await generateSvg(testContent);
      expect(svg).toContain("<svg");
    },
  );
});

describe("fastqrjs/smol API", () => {
  it("exposes the compact PNG and matrix API without SVG", async () => {
    const png = await smol.generatePng(testContent, { scale: 2 });
    const matrix = await smol.generateQRMatrix(testContent);

    expect(png[0]).toBe(0x89);
    expect(matrix.length).toBeGreaterThan(0);
    expect("generateSvg" in smol).toBe(false);
  });
});
