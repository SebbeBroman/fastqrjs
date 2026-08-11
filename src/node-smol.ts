import {
  adaptNativeSmol,
  adaptWasmSmol,
  resolveNativeBinding,
} from "./adapters.js";
import { createSmolApi } from "./api.js";
import type { SmolQRModule } from "./types.js";

export type { PngOptions, QRColorOptions } from "./types.js";

let modulePromise: Promise<SmolQRModule> | undefined;

async function load(): Promise<SmolQRModule> {
  return (modulePromise ??= (async () => {
    try {
      const native = resolveNativeBinding(await import("../napi/index.js"));
      if (native) return adaptNativeSmol(native);
    } catch {
      // Unsupported native targets fall back to the smol WASM build.
    }

    const [{ readFile }, wasm] = await Promise.all([
      import("node:fs/promises"),
      import("../wasm/smol/index.js"),
    ]);
    const bytes = await readFile(
      new URL("../wasm/smol/fast_qr_wasm_bg.wasm", import.meta.url),
    );
    await wasm.default({ module_or_path: bytes });
    return adaptWasmSmol(wasm);
  })());
}

const api = createSmolApi(load);
export const generateQRData = api.generateQRData;
export const generateQRMatrix = api.generateQRMatrix;
export const generateQRUnicode = api.generateQRUnicode;
export const generatePng = api.generatePng;
export const generateDataUri = api.generateDataUri;
