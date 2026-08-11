import init, * as wasm from "../wasm/smol/index.js";
import { adaptWasmSmol } from "./adapters.js";
import { createSmolApi } from "./api.js";
import type { SmolQRModule } from "./types.js";

export type { PngOptions, QRColorOptions } from "./types.js";

let modulePromise: Promise<SmolQRModule> | undefined;
const load = () => (modulePromise ??= init().then(() => adaptWasmSmol(wasm)));

const api = createSmolApi(load);
export const generateQRData = api.generateQRData;
export const generateQRMatrix = api.generateQRMatrix;
export const generateQRUnicode = api.generateQRUnicode;
export const generatePng = api.generatePng;
export const generateDataUri = api.generateDataUri;
