// Re-export everything from fast_qr that other packages need
pub use fast_qr::convert::{Builder, Shape};
pub use fast_qr::qr::{QRBuilder, QRCode, QRCodeError};
pub use fast_qr::{Mask, Mode, Version, ECL};

// Re-export base64 for convenience
pub use base64;

// Export our custom SVG module
pub mod svg;

// Re-export key SVG types for convenience
pub use svg::{
    to_svg, to_svg_with_options, BackgroundOptions, ColorStop, CornerDotOptions, CornerDotStyle,
    CornerSquareOptions, CornerSquareStyle, DotOptions, DotStyle, Gradient, GradientType,
    ImageOptions, Shape as SvgShape, SvgColor, SvgGenerator, SvgOptions,
};

const PNG_SIGNATURE: [u8; 8] = [137, 80, 78, 71, 13, 10, 26, 10];

const fn make_crc32_table() -> [u32; 256] {
    let mut table = [0u32; 256];
    let mut i = 0;

    while i < 256 {
        let mut crc = i as u32;
        let mut j = 0;

        while j < 8 {
            if (crc & 1) != 0 {
                crc = (crc >> 1) ^ 0xEDB8_8320;
            } else {
                crc >>= 1;
            }
            j += 1;
        }

        table[i] = crc;
        i += 1;
    }

    table
}

const CRC32_TABLE: [u32; 256] = make_crc32_table();

fn crc32_update(mut crc: u32, bytes: &[u8]) -> u32 {
    for &byte in bytes {
        let idx = ((crc ^ u32::from(byte)) & 0xFF) as usize;
        crc = (crc >> 8) ^ CRC32_TABLE[idx];
    }
    crc
}

fn adler32(bytes: &[u8]) -> u32 {
    const MOD_ADLER: u32 = 65_521;
    let mut a = 1u32;
    let mut b = 0u32;

    for chunk in bytes.chunks(5_552) {
        for &byte in chunk {
            a = (a + u32::from(byte)) % MOD_ADLER;
            b = (b + a) % MOD_ADLER;
        }
    }

    (b << 16) | a
}

fn append_u32_be(output: &mut Vec<u8>, value: u32) {
    output.extend_from_slice(&value.to_be_bytes());
}

fn append_png_chunk(output: &mut Vec<u8>, kind: &[u8; 4], data: &[u8]) {
    append_u32_be(output, data.len() as u32);
    output.extend_from_slice(kind);
    output.extend_from_slice(data);

    let mut crc = 0xFFFF_FFFF;
    crc = crc32_update(crc, kind);
    crc = crc32_update(crc, data);
    append_u32_be(output, !crc);
}

fn png_from_idat(size: u32, bit_depth: u8, color_type: u8, compressed: &[u8]) -> Vec<u8> {
    let mut ihdr = [0u8; 13];
    ihdr[..4].copy_from_slice(&size.to_be_bytes());
    ihdr[4..8].copy_from_slice(&size.to_be_bytes());
    ihdr[8] = bit_depth;
    ihdr[9] = color_type;

    let mut png = Vec::with_capacity(PNG_SIGNATURE.len() + 25 + compressed.len() + 12);
    png.extend_from_slice(&PNG_SIGNATURE);
    append_png_chunk(&mut png, b"IHDR", &ihdr);
    append_png_chunk(&mut png, b"IDAT", compressed);
    append_png_chunk(&mut png, b"IEND", &[]);
    png
}

fn zlib_stored_blocks(data: &[u8]) -> Vec<u8> {
    let mut output = Vec::with_capacity(data.len() + (data.len() / 65_535 + 1) * 5 + 6);
    output.extend_from_slice(&[0x78, 0x01]);

    let chunks = data.len().div_ceil(65_535);
    for (index, chunk) in data.chunks(65_535).enumerate() {
        let is_final = index + 1 == chunks;
        output.push(u8::from(is_final));

        let len = chunk.len() as u16;
        let nlen = !len;
        output.extend_from_slice(&len.to_le_bytes());
        output.extend_from_slice(&nlen.to_le_bytes());
        output.extend_from_slice(chunk);
    }

    append_u32_be(&mut output, adler32(data));
    output
}

fn blit_packed_bits(dst: &mut [u8], bit_offset: usize, src: &[u8], bit_len: usize) {
    if bit_len == 0 {
        return;
    }

    let byte_offset = bit_offset / 8;
    let shift = bit_offset % 8;
    let full_bytes = bit_len / 8;
    let tail_bits = bit_len % 8;

    // In 1-bit PNG: 0=black, 1=white
    // dst starts as 0xFF (all white), src has 0 bits where black pixels should be
    // We need to AND the inverted bits into dst (clearing bits for black)

    if shift == 0 {
        if full_bytes != 0 {
            for i in 0..full_bytes {
                dst[byte_offset + i] &= src[i];
            }
        }

        if tail_bits != 0 {
            let mask = 0xFF << (8 - tail_bits);
            let idx = byte_offset + full_bytes;
            dst[idx] &= src[full_bytes] | !mask;
        }

        return;
    }

    let mut out = byte_offset;

    for &byte in &src[..full_bytes] {
        dst[out] &= (byte >> shift) | !(0xFF >> shift);
        if out + 1 < dst.len() {
            dst[out + 1] &= (byte << (8 - shift)) | !(0xFF << (8 - shift));
        }
        out += 1;
    }

    if tail_bits != 0 {
        let byte = src[full_bytes];
        let mask = 0xFF << (8 - tail_bits);

        dst[out] &= ((byte & mask) >> shift) | !(mask >> shift);

        let used_in_next = tail_bits.saturating_sub(8 - shift);
        if used_in_next != 0 && out + 1 < dst.len() {
            let next_mask = 0xFF << (8 - used_in_next);
            dst[out + 1] &= ((byte << (8 - shift)) & next_mask) | !next_mask;
        }
    }
}

fn pack_qr_row_scalar<M>(qr_row: &[M], out: &mut [u8], value: impl Fn(&M) -> bool) {
    let mut x = 0usize;
    let mut i = 0usize;

    while x + 8 <= qr_row.len() {
        // In 1-bit PNG: 0=black, 1=white
        // QR dark modules should be black (0), light modules white (1)
        // First module in LSB (bit 0), last in MSB (bit 7)
        let mut byte = 0xFFu8; // all white

        if value(&qr_row[x]) {
            byte &= !(1 << 0); // set to black (LSB = first module)
        }
        if value(&qr_row[x + 1]) {
            byte &= !(1 << 1);
        }
        if value(&qr_row[x + 2]) {
            byte &= !(1 << 2);
        }
        if value(&qr_row[x + 3]) {
            byte &= !(1 << 3);
        }
        if value(&qr_row[x + 4]) {
            byte &= !(1 << 4);
        }
        if value(&qr_row[x + 5]) {
            byte &= !(1 << 5);
        }
        if value(&qr_row[x + 6]) {
            byte &= !(1 << 6);
        }
        if value(&qr_row[x + 7]) {
            byte &= !(1 << 7); // MSB = eighth module
        }

        out[i] = byte;
        x += 8;
        i += 1;
    }

    if x < qr_row.len() {
        let mut byte = 0xFFu8; // all white

        for (bit, module) in qr_row[x..].iter().enumerate() {
            if value(module) {
                byte &= !(1 << bit); // set to black (first module in LSB)
            }
        }

        out[i] = byte;
    }
}

fn encode_qr_to_smol_png_1bit(qr: &QRCode, quiet_zone: u32) -> Vec<u8> {
    let module_count = qr.size as usize;
    let mut qr_data = vec![false; module_count * module_count];
    for y in 0..qr.size {
        let row = &qr[y];
        for (x, module) in row.iter().enumerate() {
            qr_data[y * module_count + x] = module.value();
        }
    }

    let quiet = quiet_zone as usize;
    let size = module_count + quiet * 2;
    let packed_row_len = size.div_ceil(8);
    let row_len = 1 + packed_row_len;

    // Initialize with 0xFF (all white in 1-bit PNG format where 0=black, 1=white)
    let mut raw = vec![0xFFu8; row_len * size];
    for y in 0..size {
        raw[y * row_len] = 0; // filter byte
    }

    let qr_packed_len = module_count.div_ceil(8);
    let mut packed_row = vec![0xFFu8; qr_packed_len];

    for my in 0..module_count {
        packed_row.fill(0xFF); // all white

        let qr_row = &qr_data[my * module_count..(my + 1) * module_count];
        pack_qr_row_scalar(qr_row, &mut packed_row, |m| *m);

        let out_row = (my + quiet) * row_len;
        let dst = &mut raw[out_row + 1..out_row + row_len];
        if quiet % 8 == 0 {
            let byte_offset = quiet / 8;
            dst[byte_offset..byte_offset + qr_packed_len].copy_from_slice(&packed_row);
        } else {
            blit_packed_bits(dst, quiet, &packed_row, module_count);
        }
    }

    let compressed = zlib_stored_blocks(&raw);
    png_from_idat(size as u32, 1, 0, &compressed)
}

fn repeat_byte_pattern(dst: &mut [u8], src: &[u8], repeat: usize) {
    if repeat == 1 {
        // Convert 1-bit to 8-bit grayscale
        // In 1-bit PNG: 0=black, 1=white
        // In 8-bit grayscale: 0=black, 255=white
        // So we need to convert: 1-bit 0 -> 8-bit 0, 1-bit 1 -> 8-bit 255
        for (i, &byte) in src.iter().enumerate() {
            dst[i] = if byte == 0 { 0 } else { 255 };
        }
        return;
    }

    // Expand each byte by repeating its bits
    // First module in LSB (bit 0), so iterate LSB to MSB
    let mut bit_idx = 0;
    for &byte in src {
        for bit in 0..8 {
            // In 1-bit PNG: 0=black, 1=white
            let is_black = (byte >> bit) & 1 == 0;
            let val = if is_black { 0 } else { 255 }; // 0=black, 255=white in 8-bit
            let end = (bit_idx + repeat).min(dst.len());
            dst[bit_idx..end].fill(val);
            bit_idx += repeat;
            if bit_idx >= dst.len() {
                return;
            }
        }
    }
}

fn encode_qr_to_png_scaled(qr: &QRCode, scale: u32, quiet_zone: u32) -> Vec<u8> {
    let module_count = qr.size as usize;
    let scale = scale as usize;
    let quiet = quiet_zone as usize;

    // Extract QR data
    let mut qr_data = vec![false; module_count * module_count];
    for y in 0..qr.size {
        let row = &qr[y];
        for (x, module) in row.iter().enumerate() {
            qr_data[y * module_count + x] = module.value();
        }
    }

    let image_modules = module_count + quiet * 2;
    let size = image_modules * scale;
    // For 8-bit grayscale, each pixel is one byte, so row_len = 1 (filter) + size (pixels)
    let row_len = 1 + size;

    // Build a single scaled row as 8-bit grayscale
    let mut scaled_row = vec![0u8; size];

    // Build packed row template (0xFF = all white in 1-bit PNG format where 0=black, 1=white)
    let qr_packed_len = module_count.div_ceil(8);
    let mut packed_row = vec![0xFFu8; qr_packed_len];

    // Output buffer
    let mut raw = vec![0u8; row_len * size];

    for my in 0..module_count {
        // Pack this QR row (0xFF = all white, dark modules clear bits to 0)
        packed_row.fill(0xFF);
        let qr_row = &qr_data[my * module_count..(my + 1) * module_count];
        pack_qr_row_scalar(qr_row, &mut packed_row, |m| *m);

        // Expand to 8-bit grayscale with scaling
        repeat_byte_pattern(
            &mut scaled_row[quiet * scale..(quiet + module_count) * scale],
            &packed_row,
            scale,
        );

        // Fill white for quiet zones
        scaled_row[..quiet * scale].fill(255);
        scaled_row[(quiet + module_count) * scale..].fill(255);

        // Write this row 'scale' times
        for repeat_idx in 0..scale {
            let out_idx = ((quiet + my) * scale + repeat_idx) * row_len;
            raw[out_idx] = 0; // filter byte
            raw[out_idx + 1..out_idx + 1 + scaled_row.len()].copy_from_slice(&scaled_row);
        }
    }

    // Fill quiet zone rows (top and bottom)
    let quiet_rows = quiet * scale;
    for y in 0..quiet_rows {
        let row_idx = y * row_len;
        raw[row_idx] = 0; // filter byte
        raw[row_idx + 1..row_idx + row_len].fill(255);

        let bottom_idx = (size - quiet_rows + y) * row_len;
        raw[bottom_idx] = 0; // filter byte
        raw[bottom_idx + 1..bottom_idx + row_len].fill(255);
    }

    let compressed = zlib_stored_blocks(&raw);
    png_from_idat(size as u32, 8, 0, &compressed)
}

/// Parse a hex color string to RGB tuple
/// Supports: #RGB, #RRGGBB, #RRGGBBAA
fn parse_hex_color(hex: &str) -> Option<(u8, u8, u8)> {
    let hex = hex.trim();
    let hex = hex.strip_prefix('#').unwrap_or(hex);

    match hex.len() {
        3 => {
            // #RGB format - expand each 4-bit value to 8-bit
            let r = u8::from_str_radix(&hex[0..1], 16).ok()?;
            let g = u8::from_str_radix(&hex[1..2], 16).ok()?;
            let b = u8::from_str_radix(&hex[2..3], 16).ok()?;
            Some((r * 17, g * 17, b * 17)) // Expand 4-bit to 8-bit (0xF -> 0xFF)
        }
        6 => {
            // #RRGGBB format
            let r = u8::from_str_radix(&hex[0..2], 16).ok()?;
            let g = u8::from_str_radix(&hex[2..4], 16).ok()?;
            let b = u8::from_str_radix(&hex[4..6], 16).ok()?;
            Some((r, g, b))
        }
        8 => {
            // #RRGGBBAA format (ignore alpha)
            let r = u8::from_str_radix(&hex[0..2], 16).ok()?;
            let g = u8::from_str_radix(&hex[2..4], 16).ok()?;
            let b = u8::from_str_radix(&hex[4..6], 16).ok()?;
            Some((r, g, b))
        }
        _ => None,
    }
}

/// Encode QR to RGB PNG (3 bytes per pixel) - for colored output
fn encode_qr_to_png_rgb(
    qr: &QRCode,
    quiet_zone: u32,
    dark_color: (u8, u8, u8),
    light_color: (u8, u8, u8),
) -> Vec<u8> {
    let module_count = qr.size as usize;
    let quiet = quiet_zone as usize;
    let size = module_count + quiet * 2;

    // RGB = 3 bytes per pixel
    let row_len = 1 + size * 3; // filter byte + RGB data

    let mut raw = vec![0u8; row_len * size];

    // Initialize all rows with filter byte = 0
    for y in 0..size {
        raw[y * row_len] = 0;
    }

    // Fill with light color (quiet zone background)
    for y in 0..size {
        let row_start = y * row_len + 1; // Skip filter byte
        for x in 0..size {
            let pixel_start = row_start + x * 3;
            raw[pixel_start] = light_color.0;
            raw[pixel_start + 1] = light_color.1;
            raw[pixel_start + 2] = light_color.2;
        }
    }

    // Draw QR code modules
    for my in 0..module_count {
        let row = &qr[my];
        for (mx, module) in row.iter().enumerate() {
            let color = if module.value() {
                dark_color
            } else {
                light_color
            };
            let px = quiet + mx;
            let py = quiet + my;
            let pixel_idx = py * row_len + 1 + px * 3;
            raw[pixel_idx] = color.0;
            raw[pixel_idx + 1] = color.1;
            raw[pixel_idx + 2] = color.2;
        }
    }

    let compressed = zlib_stored_blocks(&raw);
    png_from_idat(size as u32, 8, 2, &compressed) // 8-bit depth, RGB color type (2)
}

/// Encode QR to scaled RGB PNG
fn encode_qr_to_png_scaled_rgb(
    qr: &QRCode,
    scale: u32,
    quiet_zone: u32,
    dark_color: (u8, u8, u8),
    light_color: (u8, u8, u8),
) -> Vec<u8> {
    let module_count = qr.size as usize;
    let scale = scale as usize;
    let quiet = quiet_zone as usize;

    let image_modules = module_count + quiet * 2;
    let size = image_modules * scale;

    // RGB = 3 bytes per pixel
    let row_len = 1 + size * 3;
    let mut raw = vec![0u8; row_len * size];

    // Build a single scaled row template
    let scaled_row_len = size * 3;
    let mut scaled_row = vec![0u8; scaled_row_len];

    // For each QR row
    for my in 0..module_count {
        let row = &qr[my];

        // Build the scaled row
        for mx in 0..module_count {
            let color = if row[mx].value() {
                dark_color
            } else {
                light_color
            };
            let px_start = (quiet + mx) * scale * 3;
            for s in 0..scale {
                let idx = px_start + s * 3;
                scaled_row[idx] = color.0;
                scaled_row[idx + 1] = color.1;
                scaled_row[idx + 2] = color.2;
            }
        }

        // Fill quiet zones with light color
        for x in 0..quiet * scale {
            let idx = x * 3;
            scaled_row[idx] = light_color.0;
            scaled_row[idx + 1] = light_color.1;
            scaled_row[idx + 2] = light_color.2;
        }
        for x in (quiet + module_count) * scale..size {
            let idx = x * 3;
            scaled_row[idx] = light_color.0;
            scaled_row[idx + 1] = light_color.1;
            scaled_row[idx + 2] = light_color.2;
        }

        // Write this row 'scale' times
        for repeat_idx in 0..scale {
            let out_idx = ((quiet + my) * scale + repeat_idx) * row_len;
            raw[out_idx] = 0; // filter byte
            raw[out_idx + 1..out_idx + 1 + scaled_row_len].copy_from_slice(&scaled_row);
        }
    }

    // Fill quiet zone rows (top and bottom)
    let quiet_rows = quiet * scale;
    for y in 0..quiet_rows {
        let row_idx = y * row_len;
        raw[row_idx] = 0; // filter byte
        for x in 0..size {
            let idx = row_idx + 1 + x * 3;
            raw[idx] = light_color.0;
            raw[idx + 1] = light_color.1;
            raw[idx + 2] = light_color.2;
        }

        let bottom_idx = (size - quiet_rows + y) * row_len;
        raw[bottom_idx] = 0; // filter byte
        for x in 0..size {
            let idx = bottom_idx + 1 + x * 3;
            raw[idx] = light_color.0;
            raw[idx + 1] = light_color.1;
            raw[idx + 2] = light_color.2;
        }
    }

    let compressed = zlib_stored_blocks(&raw);
    png_from_idat(size as u32, 8, 2, &compressed) // 8-bit depth, RGB color type (2)
}

/// Encode QR to PNG with optional colors
///
/// If colors are specified OR scale > 1, uses RGB color type
/// If no colors and scale == 1, uses optimized 1-bit grayscale
pub fn encode_png_with_colors(
    qr: &QRCode,
    scale: u32,
    quiet_zone: u32,
    color_dark: Option<&str>,
    color_light: Option<&str>,
) -> Vec<u8> {
    if scale == 0 {
        return Vec::new();
    }

    // Parse colors if provided
    let dark_rgb = color_dark.and_then(parse_hex_color);
    let light_rgb = color_light.and_then(parse_hex_color);

    // Check if we have custom colors
    let has_custom_colors = dark_rgb.is_some() || light_rgb.is_some();

    // Default colors
    let dark = dark_rgb.unwrap_or((0, 0, 0)); // Black
    let light = light_rgb.unwrap_or((255, 255, 255)); // White

    if scale == 1 && !has_custom_colors {
        // Fast path: 1-bit grayscale for b/w at scale=1
        encode_qr_to_smol_png_1bit(qr, quiet_zone)
    } else if scale == 1 {
        // RGB at scale=1 with custom colors
        encode_qr_to_png_rgb(qr, quiet_zone, dark, light)
    } else if has_custom_colors {
        // RGB scaled with custom colors
        encode_qr_to_png_scaled_rgb(qr, scale, quiet_zone, dark, light)
    } else {
        // Grayscale scaled (existing behavior)
        encode_qr_to_png_scaled(qr, scale, quiet_zone)
    }
}

pub fn encode_png_to_data_uri_with_colors(
    qr: &QRCode,
    scale: u32,
    quiet_zone: u32,
    color_dark: Option<&str>,
    color_light: Option<&str>,
) -> String {
    let png_bytes = encode_png_with_colors(qr, scale, quiet_zone, color_dark, color_light);
    use base64::{engine::general_purpose::STANDARD, Engine};
    let base64_str = STANDARD.encode(&png_bytes);
    format!("data:image/png;base64,{}", base64_str)
}

/// Original encode_png function for backward compatibility
pub fn encode_png(qr: &QRCode, scale: u32, quiet_zone: u32) -> Vec<u8> {
    encode_png_with_colors(qr, scale, quiet_zone, None, None)
}

pub fn encode_png_to_data_uri(qr: &QRCode, scale: u32, quiet_zone: u32) -> String {
    encode_png_to_data_uri_with_colors(qr, scale, quiet_zone, None, None)
}
