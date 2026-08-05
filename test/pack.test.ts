import { describe, it, expect } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const wasmBinary = join(root, "wasm", "fast_qr_wasm_bg.wasm");

describe("npm pack contents", () => {
  it("includes WASM and excludes native .node binaries", async () => {
    expect(existsSync(wasmBinary)).toBe(true);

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
    expect(packed).toContain("wasm/fast_qr_wasm_bg.wasm");
    expect(packed).toContain("wasm/index.js");
    expect(packed).toContain("wasm/index.d.ts");

    // Published package is WASM-only; native ships later as optional packages.
    expect(packed).not.toContain(".node");
    expect(packed).not.toContain("napi/");
  });
});
