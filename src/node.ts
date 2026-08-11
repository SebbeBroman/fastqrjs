import {
  adaptNativeFull,
  adaptWasmFull,
  adaptWasmSmol,
  resolveNativeBinding,
} from "./adapters.js";
import { createFullApi } from "./api.js";
import type { FullQRModule } from "./types.js";

export type {
  GradientOptions,
  GradientStop,
  PngOptions,
  QRColorOptions,
  SvgOptions,
} from "./types.js";

let modulePromise: Promise<FullQRModule> | undefined;

async function load(): Promise<FullQRModule> {
  return (modulePromise ??= (async () => {
    try {
      const native = resolveNativeBinding(await import("../napi/index.js"));
      if (native) return adaptNativeFull(native);
    } catch {
      // Unsupported native targets compose the two filesystem WASM builds.
    }

    const [{ readFile }, fullWasm, smolWasm] = await Promise.all([
      import("node:fs/promises"),
      import("../wasm/full/index.js"),
      import("../wasm/smol/index.js"),
    ]);
    const [fullBytes, smolBytes] = await Promise.all([
      readFile(new URL("../wasm/full/fast_qr_wasm_bg.wasm", import.meta.url)),
      readFile(new URL("../wasm/smol/fast_qr_wasm_bg.wasm", import.meta.url)),
    ]);
    await Promise.all([
      fullWasm.default({ module_or_path: fullBytes }),
      smolWasm.default({ module_or_path: smolBytes }),
    ]);
    return {
      ...adaptWasmFull(fullWasm),
      ...adaptWasmSmol(smolWasm),
    };
  })());
}

const api = createFullApi(load);
export const generateSvg = api.generateSvg;
export const generateQRData = api.generateQRData;
export const generateQRMatrix = api.generateQRMatrix;
export const generateQRUnicode = api.generateQRUnicode;
export const generatePng = api.generatePng;
export const generateDataUri = api.generateDataUri;
