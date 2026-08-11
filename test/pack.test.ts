import { describe, it, expect } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const root = join(import.meta.dir, "..");
const smolWasm = join(root, "wasm", "smol", "fast_qr_wasm_bg.wasm");
const fullWasm = join(root, "wasm", "full", "fast_qr_wasm_bg.wasm");
const packageJson = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
) as {
  version: string;
  optionalDependencies: Record<string, string>;
};

const nativePackages = [
  ["darwin-arm64", "fastqrjs-darwin-arm64", "darwin", "arm64"],
  ["linux-arm64-gnu", "fastqrjs-linux-arm64-gnu", "linux", "arm64", "glibc"],
  ["linux-x64-gnu", "fastqrjs-linux-x64-gnu", "linux", "x64", "glibc"],
] as const;

describe("npm package layout", () => {
  it("includes the native loader and WASM, but no platform binaries", async () => {
    expect(existsSync(smolWasm)).toBe(true);
    expect(existsSync(fullWasm)).toBe(true);

    const proc = Bun.spawn(["npm", "pack", "--dry-run"], {
      cwd: root,
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(proc.stdout).text(),
      new Response(proc.stderr).text(),
      proc.exited,
    ]);

    expect(exitCode).toBe(0);

    const packed = `${stdout}\n${stderr}`;
    expect(packed).toContain("wasm/smol/fast_qr_wasm_bg.wasm");
    expect(packed).toContain("wasm/full/fast_qr_wasm_bg.wasm");
    expect(packed).toContain("wasm/index.js");
    expect(packed).toContain("wasm/index.d.ts");
    expect(packed).toContain("dist/browser-smol.js");
    expect(packed).toContain("dist/node-smol.js");
    expect(packed).toContain("napi/index.js");
    expect(packed).toContain("napi/index.d.ts");

    // Platform binaries ship in architecture-filtered optional packages.
    expect(packed).not.toContain(".node");
  });

  it("keeps both optimized WASM artifacts within their size budgets", () => {
    const smol = readFileSync(smolWasm);
    const full = readFileSync(fullWasm);

    expect(smol.byteLength).toBeLessThanOrEqual(65_000);
    expect(full.byteLength).toBeLessThanOrEqual(150_000);
    expect(gzipSync(smol, { level: 9 }).byteLength).toBeLessThanOrEqual(32_000);
    expect(gzipSync(full, { level: 9 }).byteLength).toBeLessThanOrEqual(70_000);
  });

  it("declares matching optional packages for every supported target", () => {
    const loader = readFileSync(join(root, "napi", "index.js"), "utf8");

    expect(Object.keys(packageJson.optionalDependencies).sort()).toEqual(
      nativePackages.map(([, name]) => name).sort(),
    );

    for (const [directory, name, os, cpu, libc] of nativePackages) {
      const manifest = JSON.parse(
        readFileSync(
          join(root, "napi", "npm", directory, "package.json"),
          "utf8",
        ),
      ) as {
        name: string;
        version: string;
        os: string[];
        cpu: string[];
        libc?: string[];
        main: string;
        files: string[];
      };

      expect(manifest.name).toBe(name);
      expect(manifest.version).toBe(packageJson.version);
      expect(manifest.os).toEqual([os]);
      expect(manifest.cpu).toEqual([cpu]);
      expect(manifest.libc).toEqual(libc ? [libc] : undefined);
      expect(manifest.files).toContain(manifest.main);
      expect(packageJson.optionalDependencies[name]).toBe(packageJson.version);
      expect(loader).toContain(`require('${name}')`);

      const binary = readFileSync(
        join(root, "napi", "npm", directory, manifest.main),
      );
      if (os === "darwin") {
        expect([...binary.subarray(0, 4)]).toEqual([0xcf, 0xfa, 0xed, 0xfe]);
        expect(binary.readUInt32LE(4)).toBe(0x0100000c);
      } else {
        expect([...binary.subarray(0, 4)]).toEqual([0x7f, 0x45, 0x4c, 0x46]);
        expect(binary[4]).toBe(2);
        expect(binary.readUInt16LE(18)).toBe(cpu === "arm64" ? 183 : 62);
        expect(binary.includes(Buffer.from("GLIBC_"))).toBe(true);
      }
    }
  });
});
