import { describe, it, expect } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const wasmBinary = join(root, "wasm", "fast_qr_wasm_bg.wasm");

describe("npm pack contents", () => {
  it("includes the WASM binary required by wasm/index.js", async () => {
    expect(existsSync(wasmBinary)).toBe(true);

    const proc = Bun.spawn(["npm", "pack", "--dry-run", "--json"], {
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

    // npm prints the file list on stderr for dry-run; --json puts metadata on stdout.
    // Prefer parsing the notice lines so we assert on the actual packed paths.
    const packed = `${stdout}\n${stderr}`;
    expect(packed).toContain("wasm/fast_qr_wasm_bg.wasm");
    expect(packed).toContain("wasm/index.js");
  });
});
