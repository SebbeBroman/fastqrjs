export interface QRColorOptions {
  dark?: string;
  light?: string;
}

export interface GradientStop {
  offset: number;
  color: string;
}

export interface GradientOptions {
  type: "linear" | "radial";
  rotation?: number;
  colorStops: GradientStop[];
}

export interface SvgOptions {
  width?: number;
  height?: number;
  margin?: number;
  shape?: "square" | "circle" | "rounded";
  color?: QRColorOptions;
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
    round?: number;
  };
  image?: {
    source: string;
    size?: number;
    margin?: number;
  };
  ecl?: "L" | "M" | "Q" | "H";
  version?: number;
  mask?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
}

export interface PngOptions {
  scale?: number;
  quietZone?: number;
  ecl?: "L" | "M" | "Q" | "H";
  version?: number;
  mask?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  width?: number;
  color?: QRColorOptions;
}

export interface SmolQRModule {
  generateQRData(content: string): boolean[];
  generateQRMatrix(content: string): boolean[][];
  generateQRUnicode(content: string): string;
  generatePng(content: string, options?: PngOptions): Uint8Array;
  generateDataUri(content: string, options?: PngOptions): string;
}

export interface StyledQRModule {
  generateQRData(content: string): boolean[];
  generateQRMatrix(content: string): boolean[][];
  generateQRUnicode(content: string): string;
  generateSvg(content: string, options?: SvgOptions): string;
}

export interface FullQRModule extends SmolQRModule, StyledQRModule {}
