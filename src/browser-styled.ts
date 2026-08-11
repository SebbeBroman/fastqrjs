import init, * as wasm from "../wasm/full/index.js";
import { adaptWasmFull } from "./adapters.js";
import { createStyledApi } from "./api.js";
import type { StyledQRModule } from "./types.js";

export type {
  GradientOptions,
  GradientStop,
  QRColorOptions,
  SvgOptions,
} from "./types.js";

let modulePromise: Promise<StyledQRModule> | undefined;
const load = () =>
  (modulePromise ??= init().then(() => adaptWasmFull(wasm)));

const api = createStyledApi(load);
export const generateSvg = api.generateSvg;
