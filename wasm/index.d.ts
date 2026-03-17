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

export class QROptions {
    free(): void;
    [Symbol.dispose](): void;
    constructor();
    get color_dark(): string | undefined;
    set color_dark(value: string);
    get color_light(): string | undefined;
    set color_light(value: string);
    get ecl(): string | undefined;
    set ecl(value: string);
    get height(): number | undefined;
    set height(value: number);
    get margin(): number | undefined;
    set margin(value: number);
    get mask(): number | undefined;
    set mask(value: number);
    get shape(): string | undefined;
    set shape(value: string);
    get version(): number | undefined;
    set version(value: number);
    get width(): number | undefined;
    set width(value: number);
}

export class StyledQROptions {
    free(): void;
    [Symbol.dispose](): void;
    constructor();
    get background_color(): string | undefined;
    set background_color(value: string);
    get background_gradient_rotation(): number | undefined;
    set background_gradient_rotation(value: number);
    get background_gradient_stops(): string | undefined;
    set background_gradient_stops(value: string);
    get background_gradient_type(): string | undefined;
    set background_gradient_type(value: string);
    get background_round(): number | undefined;
    set background_round(value: number);
    get corners_dot_color(): string | undefined;
    set corners_dot_color(value: string);
    get corners_dot_gradient_rotation(): number | undefined;
    set corners_dot_gradient_rotation(value: number);
    get corners_dot_gradient_stops(): string | undefined;
    set corners_dot_gradient_stops(value: string);
    get corners_dot_gradient_type(): string | undefined;
    set corners_dot_gradient_type(value: string);
    get corners_dot_type(): string | undefined;
    set corners_dot_type(value: string);
    get corners_square_color(): string | undefined;
    set corners_square_color(value: string);
    get corners_square_gradient_rotation(): number | undefined;
    set corners_square_gradient_rotation(value: number);
    get corners_square_gradient_stops(): string | undefined;
    set corners_square_gradient_stops(value: string);
    get corners_square_gradient_type(): string | undefined;
    set corners_square_gradient_type(value: string);
    get corners_square_type(): string | undefined;
    set corners_square_type(value: string);
    get dots_color(): string | undefined;
    set dots_color(value: string);
    get dots_gradient_rotation(): number | undefined;
    set dots_gradient_rotation(value: number);
    get dots_gradient_stops(): string | undefined;
    set dots_gradient_stops(value: string);
    get dots_gradient_type(): string | undefined;
    set dots_gradient_type(value: string);
    get dots_type(): string | undefined;
    set dots_type(value: string);
    get ecl(): string | undefined;
    set ecl(value: string);
    get height(): number | undefined;
    set height(value: number);
    get image_margin(): number | undefined;
    set image_margin(value: number);
    get image_size(): number | undefined;
    set image_size(value: number);
    get image_source(): string | undefined;
    set image_source(value: string);
    get margin(): number | undefined;
    set margin(value: number);
    get mask(): number | undefined;
    set mask(value: number);
    get version(): number | undefined;
    set version(value: number);
    get width(): number | undefined;
    set width(value: number);
}

export function generate_qr_matrix(content: string): Array<any>;

export function generate_qr_png(content: string, options: PngOptions): Uint8Array;

export function generate_qr_png_data_uri(content: string, options: PngOptions): string;

export function generate_qr_styled_svg(content: string, options: StyledQROptions): string;

export function generate_qr_svg(content: string, options: QROptions): string;

export function generate_qr_unicode(content: string): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_pngoptions_free: (a: number, b: number) => void;
    readonly __wbg_qroptions_free: (a: number, b: number) => void;
    readonly __wbg_styledqroptions_free: (a: number, b: number) => void;
    readonly generate_qr_matrix: (a: number, b: number, c: number) => void;
    readonly generate_qr_png: (a: number, b: number, c: number, d: number) => void;
    readonly generate_qr_png_data_uri: (a: number, b: number, c: number, d: number) => void;
    readonly generate_qr_styled_svg: (a: number, b: number, c: number, d: number) => void;
    readonly generate_qr_svg: (a: number, b: number, c: number, d: number) => void;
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
    readonly qroptions_color_dark: (a: number, b: number) => void;
    readonly qroptions_color_light: (a: number, b: number) => void;
    readonly qroptions_ecl: (a: number, b: number) => void;
    readonly qroptions_mask: (a: number) => number;
    readonly qroptions_new: () => number;
    readonly qroptions_set_color_dark: (a: number, b: number, c: number) => void;
    readonly qroptions_set_color_light: (a: number, b: number, c: number) => void;
    readonly qroptions_set_ecl: (a: number, b: number, c: number) => void;
    readonly qroptions_set_mask: (a: number, b: number) => void;
    readonly qroptions_set_shape: (a: number, b: number, c: number) => void;
    readonly qroptions_shape: (a: number, b: number) => void;
    readonly styledqroptions_background_color: (a: number, b: number) => void;
    readonly styledqroptions_background_gradient_rotation: (a: number, b: number) => void;
    readonly styledqroptions_background_gradient_stops: (a: number, b: number) => void;
    readonly styledqroptions_background_gradient_type: (a: number, b: number) => void;
    readonly styledqroptions_background_round: (a: number, b: number) => void;
    readonly styledqroptions_corners_dot_color: (a: number, b: number) => void;
    readonly styledqroptions_corners_dot_gradient_rotation: (a: number, b: number) => void;
    readonly styledqroptions_corners_dot_gradient_stops: (a: number, b: number) => void;
    readonly styledqroptions_corners_dot_gradient_type: (a: number, b: number) => void;
    readonly styledqroptions_corners_dot_type: (a: number, b: number) => void;
    readonly styledqroptions_corners_square_color: (a: number, b: number) => void;
    readonly styledqroptions_corners_square_gradient_rotation: (a: number, b: number) => void;
    readonly styledqroptions_corners_square_gradient_stops: (a: number, b: number) => void;
    readonly styledqroptions_corners_square_gradient_type: (a: number, b: number) => void;
    readonly styledqroptions_corners_square_type: (a: number, b: number) => void;
    readonly styledqroptions_dots_color: (a: number, b: number) => void;
    readonly styledqroptions_dots_gradient_rotation: (a: number, b: number) => void;
    readonly styledqroptions_dots_gradient_stops: (a: number, b: number) => void;
    readonly styledqroptions_dots_gradient_type: (a: number, b: number) => void;
    readonly styledqroptions_dots_type: (a: number, b: number) => void;
    readonly styledqroptions_ecl: (a: number, b: number) => void;
    readonly styledqroptions_height: (a: number) => number;
    readonly styledqroptions_image_margin: (a: number) => number;
    readonly styledqroptions_image_size: (a: number, b: number) => void;
    readonly styledqroptions_image_source: (a: number, b: number) => void;
    readonly styledqroptions_margin: (a: number) => number;
    readonly styledqroptions_mask: (a: number) => number;
    readonly styledqroptions_new: () => number;
    readonly styledqroptions_set_background_color: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_background_gradient_rotation: (a: number, b: number) => void;
    readonly styledqroptions_set_background_gradient_stops: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_background_gradient_type: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_background_round: (a: number, b: number) => void;
    readonly styledqroptions_set_corners_dot_color: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_corners_dot_gradient_rotation: (a: number, b: number) => void;
    readonly styledqroptions_set_corners_dot_gradient_stops: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_corners_dot_gradient_type: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_corners_dot_type: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_corners_square_color: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_corners_square_gradient_rotation: (a: number, b: number) => void;
    readonly styledqroptions_set_corners_square_gradient_stops: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_corners_square_gradient_type: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_corners_square_type: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_dots_color: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_dots_gradient_rotation: (a: number, b: number) => void;
    readonly styledqroptions_set_dots_gradient_stops: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_dots_gradient_type: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_dots_type: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_ecl: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_height: (a: number, b: number) => void;
    readonly styledqroptions_set_image_margin: (a: number, b: number) => void;
    readonly styledqroptions_set_image_size: (a: number, b: number) => void;
    readonly styledqroptions_set_image_source: (a: number, b: number, c: number) => void;
    readonly styledqroptions_set_margin: (a: number, b: number) => void;
    readonly styledqroptions_set_mask: (a: number, b: number) => void;
    readonly styledqroptions_set_version: (a: number, b: number) => void;
    readonly styledqroptions_set_width: (a: number, b: number) => void;
    readonly styledqroptions_version: (a: number) => number;
    readonly styledqroptions_width: (a: number) => number;
    readonly qroptions_set_height: (a: number, b: number) => void;
    readonly qroptions_set_margin: (a: number, b: number) => void;
    readonly qroptions_set_version: (a: number, b: number) => void;
    readonly qroptions_set_width: (a: number, b: number) => void;
    readonly qroptions_height: (a: number) => number;
    readonly qroptions_margin: (a: number) => number;
    readonly qroptions_version: (a: number) => number;
    readonly qroptions_width: (a: number) => number;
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
