import { expect } from "bun:test";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { join } from "node:path";

/**
 * Assert wasm-bindgen JS glue and `.wasm` binary agree on import symbols,
 * then actually instantiate and generate a tiny SVG.
 *
 * Catches the publish failure mode where `wasm/index.js` was regenerated
 * without copying a matching `fast_qr_wasm_bg.wasm` (or the reverse).
 */
export async function assertWasmJsBinarySync(wasmDir: string): Promise<void> {
  const jsPath = join(wasmDir, "index.js");
  const binPath = join(wasmDir, "fast_qr_wasm_bg.wasm");

  const [jsSource, wasmBytes] = await Promise.all([
    readFile(jsPath, "utf8"),
    readFile(binPath),
  ]);

  const module = await WebAssembly.compile(
    wasmBytes.buffer.slice(
      wasmBytes.byteOffset,
      wasmBytes.byteOffset + wasmBytes.byteLength,
    ),
  );

  const requiredImports = WebAssembly.Module.imports(module)
    .filter((entry) => entry.kind === "function")
    .map((entry) => entry.name)
    .sort();

  // Glue defines callables like `__wbg_new_32b398fb48b6d94a: function(...)`.
  const provided = new Set(
    [...jsSource.matchAll(/\b(__wbg_[\w]+|__wbindgen_[\w]+)\s*:/g)].map(
      (match) => match[1],
    ),
  );

  const missing = requiredImports.filter((name) => !provided.has(name));
  if (missing.length > 0) {
    throw new Error(
      `WASM/JS symbol mismatch in ${wasmDir}: binary imports [${missing.join(
        ", ",
      )}] but wasm/index.js does not define them. Run \`bun run build:wasm\` before packing.`,
    );
  }

  const wasm = await import(pathToFileURL(jsPath).href);
  await wasm.default({
    module_or_path: wasmBytes.buffer.slice(
      wasmBytes.byteOffset,
      wasmBytes.byteOffset + wasmBytes.byteLength,
    ),
  });

  const options = new wasm.QROptions();
  const svg = wasm.generate_qr_svg("https://fastqrjs.com", options);
  expect(svg).toContain("<svg");
  expect(svg).toContain("</svg>");
}
