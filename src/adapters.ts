import type {
  FullQRModule,
  PngOptions,
  SmolQRModule,
  StyledQRModule,
  SvgOptions,
} from "./types.js";

export function resolveNativeBinding(mod: any): any | null {
  return mod?.generateQrSvg
    ? mod
    : mod?.default?.generateQrSvg
      ? mod.default
      : null;
}

export function adaptNativeSmol(mod: any): SmolQRModule {
  return {
    generateQRData: (content) => mod.generateQrMatrix(content).flat(),
    generateQRMatrix: (content) => mod.generateQrMatrix(content),
    generateQRUnicode: (content) => mod.generateQrUnicode(content),
    generatePng: (content, options) => mod.generateQrPng(content, options),
    generateDataUri: (content, options) =>
      mod.generateQrPngDataUri(content, options),
  };
}

export function adaptNativeFull(mod: any): FullQRModule {
  const smol = adaptNativeSmol(mod);
  return {
    ...smol,
    generateSvg: (content: string, options?: SvgOptions) => {
      const hasAdvancedStyling = Boolean(
        options?.dots ||
          options?.cornersSquare ||
          options?.cornersDot ||
          options?.background?.round ||
          options?.image,
      );

      if (!hasAdvancedStyling) {
        return mod.generateQrSvg(content, {
          width: options?.width,
          height: options?.height,
          margin: options?.margin,
          shape: options?.shape,
          ecl: options?.ecl,
          version: options?.version,
          mask: options?.mask,
          colorDark: options?.color?.dark,
          colorLight: options?.color?.light,
        });
      }

      const styledOptions: any = {
        width: options?.width,
        height: options?.height,
        margin: options?.margin,
        ecl: options?.ecl,
        version: options?.version,
        mask: options?.mask,
      };

      if (options?.dots) {
        styledOptions.dotsType = options.dots.type;
        if (typeof options.dots.color === "string") {
          styledOptions.dotsColor = options.dots.color;
        } else if (options.dots.color) {
          styledOptions.dotsGradientType = options.dots.color.type;
          styledOptions.dotsGradientRotation = options.dots.color.rotation;
          styledOptions.dotsGradientStops = JSON.stringify(
            options.dots.color.colorStops.map((stop) => [
              stop.offset,
              stop.color,
            ]),
          );
        }
      }

      if (options?.cornersSquare) {
        styledOptions.cornersSquareType = options.cornersSquare.type;
        if (typeof options.cornersSquare.color === "string") {
          styledOptions.cornersSquareColor = options.cornersSquare.color;
        }
      }

      if (options?.cornersDot) {
        styledOptions.cornersDotType = options.cornersDot.type;
        if (typeof options.cornersDot.color === "string") {
          styledOptions.cornersDotColor = options.cornersDot.color;
        }
      }

      if (options?.background) {
        if (typeof options.background.color === "string") {
          styledOptions.backgroundColor = options.background.color;
        }
        styledOptions.backgroundRound = options.background.round;
      }

      if (options?.image) {
        styledOptions.imageSource = options.image.source;
        styledOptions.imageSize = options.image.size;
        styledOptions.imageMargin = options.image.margin;
      }

      return mod.generateQrStyledSvg(content, styledOptions);
    },
  };
}

function createWasmPngOptions(mod: any, options?: PngOptions): any {
  const wasmOptions = new mod.PngOptions();
  if (options?.scale !== undefined) wasmOptions.scale = options.scale;
  if (options?.quietZone !== undefined)
    wasmOptions.quiet_zone = options.quietZone;
  if (options?.ecl) wasmOptions.ecl = options.ecl;
  if (options?.version !== undefined) wasmOptions.version = options.version;
  if (options?.mask !== undefined) wasmOptions.mask = options.mask;
  if (options?.width !== undefined) wasmOptions.width = options.width;
  if (options?.color?.dark) wasmOptions.color_dark = options.color.dark;
  if (options?.color?.light) wasmOptions.color_light = options.color.light;
  return wasmOptions;
}

export function adaptWasmSmol(mod: any): SmolQRModule {
  return {
    generateQRData: (content) => mod.generate_qr_matrix(content).flat(),
    generateQRMatrix: (content) => mod.generate_qr_matrix(content),
    generateQRUnicode: (content) => mod.generate_qr_unicode(content),
    generatePng: (content, options) =>
      mod.generate_qr_png(content, createWasmPngOptions(mod, options)),
    generateDataUri: (content, options) =>
      mod.generate_qr_png_data_uri(content, createWasmPngOptions(mod, options)),
  };
}

function adaptWasmData(mod: any) {
  return {
    generateQRData: (content: string) => mod.generate_qr_matrix(content).flat(),
    generateQRMatrix: (content: string) => mod.generate_qr_matrix(content),
    generateQRUnicode: (content: string) => mod.generate_qr_unicode(content),
  };
}

function setGradient(
  target: any,
  prefix: string,
  value: string | { type: string; rotation?: number; colorStops: any[] },
): void {
  if (typeof value === "string") {
    target[`${prefix}_color`] = value;
    return;
  }
  target[`${prefix}_gradient_type`] = value.type;
  if (value.rotation !== undefined) {
    target[`${prefix}_gradient_rotation`] = value.rotation;
  }
  target[`${prefix}_gradient_stops`] = JSON.stringify(
    value.colorStops.map((stop) => [stop.offset, stop.color]),
  );
}

export function adaptWasmFull(mod: any): StyledQRModule {
  const data = adaptWasmData(mod);
  return {
    ...data,
    generateSvg: (content: string, options?: SvgOptions) => {
      const hasAdvancedStyling = Boolean(
        options?.dots ||
          options?.cornersSquare ||
          options?.cornersDot ||
          options?.background?.round ||
          options?.image,
      );

      if (!hasAdvancedStyling) {
        const wasmOptions = new mod.QROptions();
        if (options?.width !== undefined) wasmOptions.width = options.width;
        if (options?.height !== undefined) wasmOptions.height = options.height;
        if (options?.margin !== undefined) wasmOptions.margin = options.margin;
        if (options?.shape) wasmOptions.shape = options.shape;
        if (options?.ecl) wasmOptions.ecl = options.ecl;
        if (options?.version !== undefined)
          wasmOptions.version = options.version;
        if (options?.mask !== undefined) wasmOptions.mask = options.mask;
        if (options?.color?.dark) wasmOptions.color_dark = options.color.dark;
        if (options?.color?.light)
          wasmOptions.color_light = options.color.light;
        return mod.generate_qr_svg(content, wasmOptions);
      }

      const wasmOptions = new mod.StyledQROptions();
      if (options?.width !== undefined) wasmOptions.width = options.width;
      if (options?.height !== undefined) wasmOptions.height = options.height;
      if (options?.margin !== undefined) wasmOptions.margin = options.margin;
      if (options?.ecl) wasmOptions.ecl = options.ecl;
      if (options?.version !== undefined) wasmOptions.version = options.version;
      if (options?.mask !== undefined) wasmOptions.mask = options.mask;

      if (options?.dots) {
        if (options.dots.type) wasmOptions.dots_type = options.dots.type;
        if (options.dots.color)
          setGradient(wasmOptions, "dots", options.dots.color);
      }
      if (options?.cornersSquare) {
        if (options.cornersSquare.type)
          wasmOptions.corners_square_type = options.cornersSquare.type;
        if (options.cornersSquare.color)
          setGradient(
            wasmOptions,
            "corners_square",
            options.cornersSquare.color,
          );
      }
      if (options?.cornersDot) {
        if (options.cornersDot.type)
          wasmOptions.corners_dot_type = options.cornersDot.type;
        if (options.cornersDot.color)
          setGradient(wasmOptions, "corners_dot", options.cornersDot.color);
      }
      if (options?.background) {
        if (options.background.color)
          setGradient(wasmOptions, "background", options.background.color);
        if (options.background.round !== undefined)
          wasmOptions.background_round = options.background.round;
      }
      if (options?.image) {
        wasmOptions.image_source = options.image.source;
        if (options.image.size !== undefined)
          wasmOptions.image_size = options.image.size;
        if (options.image.margin !== undefined)
          wasmOptions.image_margin = options.image.margin;
      }

      return mod.generate_qr_styled_svg(content, wasmOptions);
    },
  };
}
