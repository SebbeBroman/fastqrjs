export type {
  GradientOptions,
  GradientStop,
  PngOptions,
  QRColorOptions,
  SvgOptions,
} from "./types.js";

export { generateSvg } from "./browser-styled.js";
export {
  generateDataUri,
  generatePng,
  generateQRData,
  generateQRMatrix,
  generateQRUnicode,
} from "./browser-smol.js";
