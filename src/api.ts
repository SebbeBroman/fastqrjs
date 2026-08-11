import type {
  FullQRModule,
  PngOptions,
  SmolQRModule,
  StyledQRModule,
  SvgOptions,
} from "./types.js";

export interface SmolApi {
  generateQRData(content: string): Promise<boolean[]>;
  generateQRMatrix(content: string): Promise<boolean[][]>;
  generateQRUnicode(content: string): Promise<string>;
  generatePng(content: string, options?: PngOptions): Promise<Uint8Array>;
  generateDataUri(content: string, options?: PngOptions): Promise<string>;
}

export interface FullApi extends SmolApi {
  generateSvg(content: string, options?: SvgOptions): Promise<string>;
}

export interface StyledApi {
  generateSvg(content: string, options?: SvgOptions): Promise<string>;
}

export function createSmolApi(load: () => Promise<SmolQRModule>): SmolApi {
  return {
    async generateQRData(content) {
      return (await load()).generateQRData(content);
    },
    async generateQRMatrix(content) {
      return (await load()).generateQRMatrix(content);
    },
    async generateQRUnicode(content) {
      return (await load()).generateQRUnicode(content);
    },
    async generatePng(content, options) {
      return (await load()).generatePng(content, options);
    },
    async generateDataUri(content, options) {
      return (await load()).generateDataUri(content, options);
    },
  };
}

export function createFullApi(load: () => Promise<FullQRModule>): FullApi {
  const smol = createSmolApi(load);
  return {
    ...smol,
    async generateSvg(content, options) {
      return (await load()).generateSvg(content, options);
    },
  };
}

export function createStyledApi(
  load: () => Promise<StyledQRModule>,
): StyledApi {
  return {
    async generateSvg(content, options) {
      return (await load()).generateSvg(content, options);
    },
  };
}
