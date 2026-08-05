export interface QRColorOptions {
  dark?: string; // Hex color for dark modules (default: #000000)
  light?: string; // Hex color for light modules (default: #FFFFFF)
}

export interface GradientStop {
  offset: number; // 0.0 to 1.0
  color: string; // Hex color
}

export interface GradientOptions {
  type: "linear" | "radial";
  rotation?: number; // Rotation in radians (for linear gradients)
  colorStops: GradientStop[];
}

export interface SvgOptions {
  // Size options
  width?: number;
  height?: number;
  margin?: number; // Quiet zone margin in modules (default: 4)

  // Styling options
  shape?: "square" | "circle" | "rounded"; // Simple module shapes
  color?: QRColorOptions; // Simple color options

  // Advanced styling (when these are set, shape/color are ignored)
  dots?: {
    type?: "square" | "square-rounded" | "rounded" | "dots";
    color?: string | GradientOptions;
  };

  cornersSquare?: {
    type?: "square" | "rounded" | "dot";
    color?: string | GradientOptions;
  };

  cornersDot?: {
    type?: "square" | "dot";
    color?: string | GradientOptions;
  };

  background?: {
    color?: string | GradientOptions;
    round?: number; // Border radius (0.0 to 1.0)
  };

  image?: {
    source: string; // URL or base64 data URL
    size?: number; // Size as fraction (0.0 to 1.0)
    margin?: number;
  };

  // QR code options
  ecl?: "L" | "M" | "Q" | "H"; // Error correction level
  version?: number; // QR version (1-40)
  mask?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7; // Mask pattern (0-7)
}

export interface PngOptions {
  scale?: number; // Pixel scale per module (default: 10)
  quietZone?: number; // Quiet zone margin in modules (default: 4)
  ecl?: "L" | "M" | "Q" | "H"; // Error correction level
  version?: number; // QR version (1-40)
  mask?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7; // Mask pattern (0-7)
  width?: number; // Output width in pixels (calculates scale automatically)
  color?: QRColorOptions; // Custom colors for PNG output (uses fast 1-bit when not specified)
}

export interface QRModule {
  generateSvg(content: string, options?: SvgOptions): string;
  generateQRData(content: string): boolean[];
  generateQRMatrix(content: string): boolean[][];
  generateQRUnicode?(content: string): string;
  generateQRPng?(content: string, options?: PngOptions): Uint8Array;
  generateQRDataUri?(content: string, options?: PngOptions): string;
}

let nativeModule: QRModule | null = null;
let wasmModule: QRModule | null = null;

function resolveBindingModule(mod: any): any | null {
  // CJS/ESM interop may put exports on .default; Bun can also resolve a
  // missing native binding to an empty module object — treat that as failure.
  const binding = mod?.generateQrSvg
    ? mod
    : mod?.default?.generateQrSvg
      ? mod.default
      : null;
  return binding;
}

async function loadNative(): Promise<QRModule | null> {
  if (nativeModule) return nativeModule;
  try {
    // Try relative import first (when running from source), then package import
    let mod: any;
    try {
      mod = resolveBindingModule(await import("../napi/index.js"));
    } catch {
      mod = null;
    }
    if (!mod) {
      try {
        mod = resolveBindingModule(await import("fastqrjs/napi"));
      } catch {
        mod = null;
      }
    }
    if (!mod) return null;
    nativeModule = {
      generateSvg: (content: string, options?: SvgOptions) => {
        // Check if using advanced styling
        const hasAdvancedStyling =
          options?.dots ||
          options?.cornersSquare ||
          options?.cornersDot ||
          options?.background?.round ||
          options?.image;

        if (hasAdvancedStyling) {
          // Use styled SVG API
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
                options.dots.color.colorStops.map((s) => [s.offset, s.color]),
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
        } else {
          // Use simple SVG API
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
      },
      generateQRData: (content: string) => mod.generateQrMatrix(content).flat(),
      generateQRMatrix: mod.generateQrMatrix,
      generateQRUnicode: mod.generateQrUnicode,
      generateQRPng: mod.generateQrPng,
      generateQRDataUri: mod.generateQrPngDataUri,
    };
    return nativeModule;
  } catch (e) {
    return null;
  }
}

async function loadWASM(): Promise<QRModule | null> {
  if (wasmModule) return wasmModule;
  try {
    // Try relative import first (when running from source), then package import
    let mod: any;
    try {
      mod = await import("../wasm/index.js");
    } catch {
      mod = null;
    }
    if (!mod?.generate_qr_svg) {
      try {
        mod = await import("fastqrjs/wasm");
      } catch {
        mod = null;
      }
    }
    if (!mod?.generate_qr_svg || typeof mod.default !== "function") {
      return null;
    }
    await mod.default();
    wasmModule = {
      generateSvg: (content: string, options?: SvgOptions) => {
        // Check if using advanced styling
        const hasAdvancedStyling =
          options?.dots ||
          options?.cornersSquare ||
          options?.cornersDot ||
          options?.background?.round ||
          options?.image;

        if (hasAdvancedStyling) {
          // Use styled SVG API
          const wasmOptions = new mod.StyledQROptions();
          if (options?.width) wasmOptions.width = options.width;
          if (options?.height) wasmOptions.height = options.height;
          if (options?.margin) wasmOptions.margin = options.margin;
          if (options?.ecl) wasmOptions.ecl = options.ecl;
          if (options?.version) wasmOptions.version = options.version;
          if (options?.mask !== undefined) wasmOptions.mask = options.mask;

          if (options?.dots) {
            if (options.dots.type) wasmOptions.dots_type = options.dots.type;
            if (typeof options.dots.color === "string") {
              wasmOptions.dots_color = options.dots.color;
            } else if (options.dots.color) {
              wasmOptions.dots_gradient_type = options.dots.color.type;
              if (options.dots.color.rotation !== undefined) {
                wasmOptions.dots_gradient_rotation =
                  options.dots.color.rotation;
              }
              wasmOptions.dots_gradient_stops = JSON.stringify(
                options.dots.color.colorStops.map((s) => [s.offset, s.color]),
              );
            }
          }

          if (options?.cornersSquare) {
            if (options.cornersSquare.type)
              wasmOptions.corners_square_type = options.cornersSquare.type;
            if (typeof options.cornersSquare.color === "string") {
              wasmOptions.corners_square_color = options.cornersSquare.color;
            } else if (options.cornersSquare.color) {
              wasmOptions.corners_square_gradient_type =
                options.cornersSquare.color.type;
              if (options.cornersSquare.color.rotation !== undefined) {
                wasmOptions.corners_square_gradient_rotation =
                  options.cornersSquare.color.rotation;
              }
              wasmOptions.corners_square_gradient_stops = JSON.stringify(
                options.cornersSquare.color.colorStops.map((s) => [
                  s.offset,
                  s.color,
                ]),
              );
            }
          }

          if (options?.cornersDot) {
            if (options.cornersDot.type)
              wasmOptions.corners_dot_type = options.cornersDot.type;
            if (typeof options.cornersDot.color === "string") {
              wasmOptions.corners_dot_color = options.cornersDot.color;
            } else if (options.cornersDot.color) {
              wasmOptions.corners_dot_gradient_type =
                options.cornersDot.color.type;
              if (options.cornersDot.color.rotation !== undefined) {
                wasmOptions.corners_dot_gradient_rotation =
                  options.cornersDot.color.rotation;
              }
              wasmOptions.corners_dot_gradient_stops = JSON.stringify(
                options.cornersDot.color.colorStops.map((s) => [
                  s.offset,
                  s.color,
                ]),
              );
            }
          }

          if (options?.background) {
            if (typeof options.background.color === "string") {
              wasmOptions.background_color = options.background.color;
            } else if (options.background.color) {
              wasmOptions.background_gradient_type =
                options.background.color.type;
              if (options.background.color.rotation !== undefined) {
                wasmOptions.background_gradient_rotation =
                  options.background.color.rotation;
              }
              wasmOptions.background_gradient_stops = JSON.stringify(
                options.background.color.colorStops.map((s) => [
                  s.offset,
                  s.color,
                ]),
              );
            }
            if (options.background.round !== undefined) {
              wasmOptions.background_round = options.background.round;
            }
          }

          if (options?.image) {
            wasmOptions.image_source = options.image.source;
            if (options.image.size !== undefined)
              wasmOptions.image_size = options.image.size;
            if (options.image.margin !== undefined)
              wasmOptions.image_margin = options.image.margin;
          }

          return mod.generate_qr_styled_svg(content, wasmOptions);
        } else {
          // Use simple SVG API
          const wasmOptions = new mod.QROptions();
          if (options?.width) wasmOptions.width = options.width;
          if (options?.height) wasmOptions.height = options.height;
          if (options?.margin) wasmOptions.margin = options.margin;
          if (options?.shape) wasmOptions.shape = options.shape;
          if (options?.ecl) wasmOptions.ecl = options.ecl;
          if (options?.version) wasmOptions.version = options.version;
          if (options?.mask !== undefined) wasmOptions.mask = options.mask;
          if (options?.color?.dark) wasmOptions.color_dark = options.color.dark;
          if (options?.color?.light)
            wasmOptions.color_light = options.color.light;
          return mod.generate_qr_svg(content, wasmOptions);
        }
      },
      generateQRData: (content: string) => {
        const matrix = mod.generate_qr_matrix(content);
        return matrix.flat();
      },
      generateQRMatrix: (content: string) => {
        return mod.generate_qr_matrix(content);
      },
      generateQRUnicode: mod.generate_qr_unicode,
      generateQRPng: (content: string, options?: PngOptions) => {
        const wasmOptions = new mod.PngOptions();
        if (options?.scale) wasmOptions.scale = options.scale;
        if (options?.quietZone) wasmOptions.quiet_zone = options.quietZone;
        if (options?.ecl) wasmOptions.ecl = options.ecl;
        if (options?.version) wasmOptions.version = options.version;
        if (options?.mask !== undefined) wasmOptions.mask = options.mask;
        if (options?.width) wasmOptions.width = options.width;
        if (options?.color?.dark) wasmOptions.color_dark = options.color.dark;
        if (options?.color?.light)
          wasmOptions.color_light = options.color.light;
        return mod.generate_qr_png(content, wasmOptions);
      },
      generateQRDataUri: (content: string, options?: PngOptions) => {
        const wasmOptions = new mod.PngOptions();
        if (options?.scale) wasmOptions.scale = options.scale;
        if (options?.quietZone) wasmOptions.quiet_zone = options.quietZone;
        if (options?.ecl) wasmOptions.ecl = options.ecl;
        if (options?.version) wasmOptions.version = options.version;
        if (options?.mask !== undefined) wasmOptions.mask = options.mask;
        if (options?.width) wasmOptions.width = options.width;
        if (options?.color?.dark) wasmOptions.color_dark = options.color.dark;
        if (options?.color?.light)
          wasmOptions.color_light = options.color.light;
        return mod.generate_qr_png_data_uri(content, wasmOptions);
      },
    };
    return wasmModule;
  } catch (e) {
    return null;
  }
}

async function getModule(): Promise<QRModule> {
  let mod = await loadNative();
  if (mod) return mod;

  mod = await loadWASM();
  if (mod) return mod;

  throw new Error(
    "Failed to load QR module. Neither native nor WASM module could be loaded.",
  );
}

/**
 * Generate a QR code SVG with unified options.
 *
 * **Simple usage** (basic SVG with optional colors):
 * ```ts
 * const svg = await generateSvg('https://fastqrjs.com');
 * const svg = await generateSvg('https://fastqrjs.com', { shape: 'rounded', color: { dark: '#000' } });
 * ```
 *
 * **Advanced usage** (styled SVG with custom shapes, gradients, etc.):
 * ```ts
 * const svg = await generateSvg('https://fastqrjs.com', {
 *   width: 400,
 *   dots: {
 *     type: 'rounded',
 *     color: {
 *       type: 'linear',
 *       rotation: 45,
 *       colorStops: [
 *         { offset: 0, color: '#FF6B6B' },
 *         { offset: 1, color: '#4ECDC4' }
 *       ]
 *     }
 *   },
 *   cornersSquare: { type: 'dot', color: '#e74c3c' }
 * });
 * ```
 */
export async function generateSvg(
  content: string,
  options?: SvgOptions,
): Promise<string> {
  const mod = await getModule();
  return mod.generateSvg(content, options);
}

export async function generateQRData(content: string): Promise<boolean[]> {
  const mod = await getModule();
  return mod.generateQRData(content);
}

export async function generateQRMatrix(content: string): Promise<boolean[][]> {
  const mod = await getModule();
  return mod.generateQRMatrix(content);
}

export async function generateQRUnicode(content: string): Promise<string> {
  const mod = await getModule();
  if (!mod.generateQRUnicode) {
    throw new Error("generateQRUnicode not available in this module");
  }
  return mod.generateQRUnicode(content);
}

export async function generatePng(
  content: string,
  options?: PngOptions,
): Promise<Uint8Array> {
  const mod = await getModule();
  if (!mod.generateQRPng) {
    throw new Error("generatePng not available");
  }
  return mod.generateQRPng(content, options);
}

/**
 * Generate a QR code PNG as a base64 data URI.
 * Works in both Node.js and browsers.
 *
 * @example
 * ```html
 * <img src={await generateQRDataUri('https://fastqrjs.com')} />
 * ```
 */
export async function generateDataUri(
  content: string,
  options?: PngOptions,
): Promise<string> {
  const mod = await getModule();
  if (!mod.generateQRDataUri) {
    throw new Error("generateDataUri not available");
  }
  return mod.generateQRDataUri(content, options);
}
