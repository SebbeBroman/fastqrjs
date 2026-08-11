use fast_qr_core::{encode_png_with_colors, QRBuilder, Version, ECL};
use rxing::BarcodeFormat;

const URL: &str = "https://example.com/";

// ── PNG decoding ───────────────────────────────────────────────────────────

fn scan(png_bytes: &[u8]) -> Option<String> {
    // Load PNG and convert to luma for rxing
    let img = image::load_from_memory_with_format(png_bytes, image::ImageFormat::Png).ok()?;
    let rgb = img.to_rgb8();
    let (w, h) = rgb.dimensions();

    // Convert RGB to luma using standard weights
    let luma: Vec<u8> = rgb
        .pixels()
        .map(|p| {
            let r = p[0] as u32;
            let g = p[1] as u32;
            let b = p[2] as u32;
            ((r * 299 + g * 587 + b * 114) / 1000) as u8
        })
        .collect();

    rxing::helpers::detect_in_luma(luma, w, h, Some(BarcodeFormat::QR_CODE))
        .ok()
        .map(|r| r.getText().to_string())
}

fn assert_scan(png: &[u8], label: &str) {
    match scan(png) {
        Some(ref t) if t == URL => {}
        Some(ref t) => panic!("{label}: decoded '{t}', expected '{URL}'"),
        None => panic!("{label}: could not decode QR code"),
    }
}

fn qr() -> fast_qr_core::QRCode {
    QRBuilder::new(URL).build().unwrap()
}

// ── Basic PNG encoding ─────────────────────────────────────────────────────

#[test]
fn png_scale_2() {
    let png = encode_png_with_colors(&qr(), 2, 4, None, None);
    assert_scan(&png, "png_scale_2");
}

#[test]
fn png_scale_1_has_correct_pixel_order_and_scans() {
    let qr = qr();
    let quiet = 4u32;
    let png = encode_png_with_colors(&qr, 1, quiet, None, None);
    let img = image::load_from_memory_with_format(&png, image::ImageFormat::Png)
        .expect("scale-1 PNG should decode")
        .to_luma8();
    let qr_size = qr.size as u32;

    assert_eq!(img.width(), qr_size + quiet * 2);
    assert_eq!(img.height(), qr_size + quiet * 2);
    for y in 0..img.height() {
        for x in 0..img.width() {
            let inside_qr = x >= quiet && x < quiet + qr_size && y >= quiet && y < quiet + qr_size;
            let is_dark = inside_qr && qr[(y - quiet) as usize][(x - quiet) as usize].value();
            assert_eq!(
                img.get_pixel(x, y).0[0],
                if is_dark { 0 } else { 255 },
                "wrong pixel at ({x}, {y})"
            );
        }
    }

    assert_scan(&png, "png_scale_1");
}

#[test]
fn png_scale_4() {
    let png = encode_png_with_colors(&qr(), 4, 4, None, None);
    assert_scan(&png, "png_scale_4");
}

#[test]
fn png_scale_10() {
    let png = encode_png_with_colors(&qr(), 10, 4, None, None);
    assert_scan(&png, "png_scale_10");
}

// ── Custom colors ──────────────────────────────────────────────────────────

#[test]
fn png_custom_colors() {
    let png = encode_png_with_colors(&qr(), 4, 4, Some("#8B5CF6"), Some("#F5F3FF"));
    assert_scan(&png, "png_custom_colors");
}

#[test]
fn png_scale_1_rgb() {
    // Scale 1 with custom colors uses RGB format which scans reliably
    let png = encode_png_with_colors(&qr(), 1, 4, Some("#000000"), Some("#FFFFFF"));
    assert_scan(&png, "png_scale_1_rgb");
}

// ── Large QR codes ─────────────────────────────────────────────────────────

#[test]
fn png_large_qr() {
    const LARGE_URL: &str =
        "This is a much longer string to test larger QR codes with more data modules";
    let large = QRBuilder::new(LARGE_URL).build().unwrap();
    let png = encode_png_with_colors(&large, 4, 4, None, None);

    match scan(&png) {
        Some(ref t) if t == LARGE_URL => {}
        Some(ref t) => panic!("png_large_qr: decoded '{t}', expected '{LARGE_URL}'"),
        None => panic!("png_large_qr: could not decode QR code"),
    }
}

// ── Version tests (V01-V10) ────────────────────────────────────────────────

fn byte_payload(len: usize) -> String {
    (0x20u8..=0x7e)
        .cycle()
        .take(len)
        .map(|b| b as char)
        .collect()
}

fn v10_png_bytes(version: Version, ecl: ECL, capacity: usize) -> (String, Vec<u8>) {
    let data = byte_payload(capacity);
    let qr = QRBuilder::new(data.as_bytes())
        .ecl(ecl)
        .version(version)
        .build()
        .expect("build failed");
    let png = encode_png_with_colors(&qr, 4, 4, None, None);
    (data, png)
}

fn assert_scan_str(png: &[u8], expected: &str, label: &str) {
    match scan(png) {
        Some(ref t) if t == expected => {}
        Some(ref t) => panic!(
            "{label}: decoded {} chars, expected {} chars\nfirst 80: '{}'",
            t.len(),
            expected.len(),
            &t[..t.len().min(80)]
        ),
        None => panic!("{label}: could not decode QR code"),
    }
}

macro_rules! v10_png_tests {
    ($v:expr, $vname:ident, $l:expr, $m:expr, $q:expr, $h:expr) => {
        paste::paste! {
            #[test]
            fn [<png_ $vname _byte_l>]() {
                let (data, png) = v10_png_bytes($v, ECL::L, $l);
                assert_scan_str(&png, &data, stringify!([<png_ $vname _byte_l>]));
            }
            #[test]
            fn [<png_ $vname _byte_m>]() {
                let (data, png) = v10_png_bytes($v, ECL::M, $m);
                assert_scan_str(&png, &data, stringify!([<png_ $vname _byte_m>]));
            }
            #[test]
            fn [<png_ $vname _byte_q>]() {
                let (data, png) = v10_png_bytes($v, ECL::Q, $q);
                assert_scan_str(&png, &data, stringify!([<png_ $vname _byte_q>]));
            }
            #[test]
            fn [<png_ $vname _byte_h>]() {
                let (data, png) = v10_png_bytes($v, ECL::H, $h);
                assert_scan_str(&png, &data, stringify!([<png_ $vname _byte_h>]));
            }
        }
    };
}

v10_png_tests!(Version::V01, v01, 17, 14, 11, 7);
v10_png_tests!(Version::V02, v02, 32, 26, 20, 14);
v10_png_tests!(Version::V03, v03, 53, 42, 32, 24);
v10_png_tests!(Version::V04, v04, 78, 62, 46, 34);
v10_png_tests!(Version::V05, v05, 106, 84, 60, 44);
v10_png_tests!(Version::V06, v06, 134, 106, 74, 58);
v10_png_tests!(Version::V07, v07, 154, 122, 86, 64);
v10_png_tests!(Version::V08, v08, 192, 152, 108, 84);
v10_png_tests!(Version::V09, v09, 230, 180, 130, 98);
v10_png_tests!(Version::V10, v10, 271, 213, 151, 119);

// ── Version 40 (maximum, 177×177 modules) ───────────────────────────────────

fn v40_png(data: &str, ecl: ECL) -> Vec<u8> {
    let qr = QRBuilder::new(data.as_bytes())
        .ecl(ecl)
        .version(Version::V40)
        .build()
        .expect("V40 build failed");
    assert_eq!(qr.size, 177, "V40 should be 177 modules");
    encode_png_with_colors(&qr, 6, 4, None, None)
}

// Numeric — L (7089 digits, max capacity)
#[test]
fn png_v40_numeric_l_max() {
    let data = "1234567890".repeat(709)[..7089].to_string();
    let png = v40_png(&data, ECL::L);
    assert_scan_str(&png, &data, "png_v40_numeric_l_max");
}

// Numeric — H (3057 digits)
#[test]
fn png_v40_numeric_h_max() {
    let data = "9876543210".repeat(306)[..3057].to_string();
    let png = v40_png(&data, ECL::H);
    assert_scan_str(&png, &data, "png_v40_numeric_h_max");
}

// Byte — L (2953 bytes, max capacity)
#[test]
fn png_v40_byte_l_max() {
    let data: String = (0x20u8..=0x7e)
        .cycle()
        .take(2953)
        .map(|b| b as char)
        .collect();
    let png = v40_png(&data, ECL::L);
    assert_scan_str(&png, &data, "png_v40_byte_l_max");
}

// Byte — H (1273 bytes)
#[test]
fn png_v40_byte_h_max() {
    let data: String = (0x20u8..=0x7e)
        .cycle()
        .take(1273)
        .map(|b| b as char)
        .collect();
    let png = v40_png(&data, ECL::H);
    assert_scan_str(&png, &data, "png_v40_byte_h_max");
}
