import {
  generatePng,
  generateQRMatrix,
  generateSvg,
  type PngOptions,
  type SvgOptions,
} from "fastqrjs";
import * as smol from "fastqrjs/smol";
import * as styled from "fastqrjs/styled";
import initSmol, {
  PngOptions as RawPngOptions,
  generate_qr_png,
} from "fastqrjs/wasm/smol";

const pngOptions: PngOptions = { scale: 4, ecl: "M" };
const svgOptions: SvgOptions = { dots: { type: "rounded" } };

void generatePng("types", pngOptions);
void generateQRMatrix("types");
void generateSvg("types", svgOptions);
void smol.generatePng("types", pngOptions);
void styled.generateSvg("types", svgOptions);

// The compact high-level API deliberately excludes SVG generation.
// @ts-expect-error generateSvg is only available from fastqrjs or fastqrjs/full
void smol.generateSvg("types");

// The styled high-level API deliberately excludes PNG generation.
// @ts-expect-error generatePng is only available from fastqrjs or fastqrjs/smol
void styled.generatePng("types");

void initSmol;
void generate_qr_png;
void RawPngOptions;
