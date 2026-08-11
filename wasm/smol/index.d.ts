/* tslint:disable */
/* eslint-disable */

export class PngOptions {
    free(): void;
    [Symbol.dispose](): void;
    constructor();
    get color_dark(): string | undefined;
    set color_dark(value: string);
    get color_light(): string | undefined;
    set color_light(value: string);
    get ecl(): string | undefined;
    set ecl(value: string);
    get mask(): number | undefined;
    set mask(value: number);
    get quiet_zone(): number | undefined;
    set quiet_zone(value: number);
    get scale(): number | undefined;
    set scale(value: number);
    get version(): number | undefined;
    set version(value: number);
    get width(): number | undefined;
    set width(value: number);
}

export function generate_qr_matrix(content: string): Array<any>;

export function generate_qr_png(content: string, options: PngOptions): Uint8Array;

export function generate_qr_png_data_uri(content: string, options: PngOptions): string;

export function generate_qr_unicode(content: string): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_pngoptions_free: (a: number, b: number) => void;
    readonly generate_qr_matrix: (a: number, b: number, c: number) => void;
    readonly generate_qr_png: (a: number, b: number, c: number, d: number) => void;
    readonly generate_qr_png_data_uri: (a: number, b: number, c: number, d: number) => void;
    readonly generate_qr_unicode: (a: number, b: number, c: number) => void;
    readonly pngoptions_color_dark: (a: number, b: number) => void;
    readonly pngoptions_color_light: (a: number, b: number) => void;
    readonly pngoptions_ecl: (a: number, b: number) => void;
    readonly pngoptions_mask: (a: number) => number;
    readonly pngoptions_new: () => number;
    readonly pngoptions_quiet_zone: (a: number) => number;
    readonly pngoptions_scale: (a: number) => number;
    readonly pngoptions_set_color_dark: (a: number, b: number, c: number) => void;
    readonly pngoptions_set_color_light: (a: number, b: number, c: number) => void;
    readonly pngoptions_set_ecl: (a: number, b: number, c: number) => void;
    readonly pngoptions_set_mask: (a: number, b: number) => void;
    readonly pngoptions_set_quiet_zone: (a: number, b: number) => void;
    readonly pngoptions_set_scale: (a: number, b: number) => void;
    readonly pngoptions_set_version: (a: number, b: number) => void;
    readonly pngoptions_set_width: (a: number, b: number) => void;
    readonly pngoptions_version: (a: number) => number;
    readonly pngoptions_width: (a: number) => number;
    readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
    readonly __wbindgen_export: (a: number, b: number) => number;
    readonly __wbindgen_export2: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_export3: (a: number, b: number, c: number) => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
