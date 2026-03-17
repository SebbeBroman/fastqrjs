use fast_qr_core::{
    svg::{
        to_svg_with_options, BackgroundOptions, ColorStop, CornerDotOptions, CornerDotStyle,
        CornerSquareOptions, CornerSquareStyle, DotOptions, DotStyle, Gradient, GradientType,
        ImageOptions, SvgColor, SvgOptions,
    },
    Mode, QRBuilder, Version, ECL,
};
use rxing::BarcodeFormat;

const URL: &str = "https://example.com/";

// ── SVG → luma pixels ──────────────────────────────────────────────────────

fn render_svg_to_luma(svg_str: &str) -> (Vec<u8>, u32, u32) {
    let tree =
        resvg::usvg::Tree::from_str(svg_str, &resvg::usvg::Options::default()).expect("parse SVG");

    let w = tree.size().width().ceil() as u32;
    let h = tree.size().height().ceil() as u32;
    let mut pixmap = resvg::tiny_skia::Pixmap::new(w, h).expect("pixmap");
    pixmap.fill(resvg::tiny_skia::Color::WHITE);

    resvg::render(
        &tree,
        resvg::tiny_skia::Transform::default(),
        &mut pixmap.as_mut(),
    );

    // Premultiplied RGBA → luma (u32 arithmetic throughout to avoid overflow)
    let luma: Vec<u8> = pixmap
        .pixels()
        .iter()
        .map(|p| {
            let a = p.alpha() as u32;
            let (r, g, b): (u32, u32, u32) = if a == 0 {
                (255, 255, 255)
            } else {
                (
                    p.red() as u32 * 255 / a,
                    p.green() as u32 * 255 / a,
                    p.blue() as u32 * 255 / a,
                )
            };
            ((r * 299 + g * 587 + b * 114) / 1000) as u8
        })
        .collect();

    (luma, w, h)
}

fn scan(svg_str: &str) -> Option<String> {
    let (luma, w, h) = render_svg_to_luma(svg_str);
    // Apply threshold to convert grayscale to binary for more reliable scanning
    let binary: Vec<u8> = luma
        .iter()
        .map(|&p| if p < 128 { 0 } else { 255 })
        .collect();
    rxing::helpers::detect_in_luma(binary, w, h, Some(BarcodeFormat::QR_CODE))
        .ok()
        .map(|r| r.getText().to_string())
}

fn assert_scan(svg: &str, label: &str) {
    match scan(svg) {
        Some(ref t) if t == URL => {}
        Some(ref t) => panic!("{label}: decoded '{t}', expected '{URL}'"),
        None => panic!("{label}: could not decode QR code"),
    }
}

fn qr() -> fast_qr_core::QRCode {
    QRBuilder::new(URL).build().unwrap()
}

// Inline SVG logo (black ring) used as image overlay in tests
const LOGO: &str = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%23000'/%3E%3Ccircle cx='50' cy='50' r='30' fill='white'/%3E%3C/svg%3E";

// ── Dot styles ──────────────────────────────────────────────────────────────

#[test]
fn dot_square() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Square,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            ..Default::default()
        },
    );
    assert_scan(&svg, "dot_square");
}

#[test]
fn dot_circle() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Dots,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            ..Default::default()
        },
    );
    assert_scan(&svg, "dot_circle");
}

#[test]
fn dot_square_rounded() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::SquareRounded,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            ..Default::default()
        },
    );
    assert_scan(&svg, "dot_square_rounded");
}

#[test]
fn dot_rounded() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Rounded,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            ..Default::default()
        },
    );
    assert_scan(&svg, "dot_rounded");
}

// ── Corner square styles ────────────────────────────────────────────────────

#[test]
fn corner_square_square() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            corners_square_options: Some(CornerSquareOptions {
                style: CornerSquareStyle::Square,
                color: SvgColor::from_hex("#000000"),
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "corner_square_square");
}

#[test]
fn corner_square_dot() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            corners_square_options: Some(CornerSquareOptions {
                style: CornerSquareStyle::Dot,
                color: SvgColor::from_hex("#000000"),
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "corner_square_dot");
}

#[test]
fn corner_square_rounded() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            corners_square_options: Some(CornerSquareOptions {
                style: CornerSquareStyle::Rounded,
                color: SvgColor::from_hex("#000000"),
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "corner_square_rounded");
}

// ── Corner dot styles ───────────────────────────────────────────────────────

#[test]
fn corner_dot_square() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            corners_dot_options: Some(CornerDotOptions {
                style: CornerDotStyle::Square,
                color: SvgColor::from_hex("#000000"),
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "corner_dot_square");
}

#[test]
fn corner_dot_dot() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            corners_dot_options: Some(CornerDotOptions {
                style: CornerDotStyle::Dot,
                color: SvgColor::from_hex("#000000"),
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "corner_dot_dot");
}

// ── Gradients ───────────────────────────────────────────────────────────────

#[test]
fn gradient_linear() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Square,
                color: SvgColor::Gradient(Gradient {
                    gradient_type: GradientType::Linear,
                    rotation: 0.0,
                    color_stops: vec![
                        ColorStop {
                            offset: 0.0,
                            color: "#000000".into(),
                        },
                        ColorStop {
                            offset: 1.0,
                            color: "#333333".into(),
                        },
                    ],
                }),
                round_size: true,
            },
            ..Default::default()
        },
    );
    assert_scan(&svg, "gradient_linear");
}

#[test]
fn gradient_radial() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Square,
                color: SvgColor::Gradient(Gradient {
                    gradient_type: GradientType::Radial,
                    rotation: 0.0,
                    color_stops: vec![
                        ColorStop {
                            offset: 0.0,
                            color: "#000000".into(),
                        },
                        ColorStop {
                            offset: 1.0,
                            color: "#555555".into(),
                        },
                    ],
                }),
                round_size: true,
            },
            ..Default::default()
        },
    );
    assert_scan(&svg, "gradient_radial");
}

// ── Background ──────────────────────────────────────────────────────────────

#[test]
fn background_solid() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            background_options: Some(BackgroundOptions {
                color: SvgColor::from_hex("#F0F0F0"),
                round: 0.0,
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "background_solid");
}

#[test]
fn background_rounded() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            background_options: Some(BackgroundOptions {
                color: SvgColor::from_hex("#EEEEEE"),
                round: 0.1,
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "background_rounded");
}

// ── Image overlay ────────────────────────────────────────────────────────────
//
// Hiding background dots removes data modules from the QR. Use ECL::H (30%
// recovery capacity). Note: resvg cannot render SVG data-URL images, so the
// logo won't appear in the rendered pixmap — but the test still validates that
// the dot-hiding exclusion zone is sized so the code remains decodable.
//
// Safe sizing rule: (image_size * count)^2 < 0.25 * count^2 * 0.3 (ECL::H).
// With image_size=0.25 and margin=0, the hidden zone is ~7×7 modules ≈ 6%,
// well within the 30% recovery budget.

#[test]
fn image_hide_dots() {
    let qr = QRBuilder::new(URL).ecl(ECL::H).build().unwrap();
    let svg = to_svg_with_options(
        &qr,
        SvgOptions {
            size: 300,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Rounded,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            image_options: Some(ImageOptions {
                image: LOGO.into(),
                hide_background_dots: true,
                image_size: 0.25,
                margin: 0,
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "image_hide_dots");
}

#[test]
fn image_no_hide() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Square,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            image_options: Some(ImageOptions {
                image: LOGO.into(),
                hide_background_dots: false,
                image_size: 0.2,
                margin: 0,
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "image_no_hide");
}

// ── Full combos ──────────────────────────────────────────────────────────────

#[test]
fn full_styled() {
    let svg = to_svg_with_options(
        &qr(),
        SvgOptions {
            size: 300,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Rounded,
                color: SvgColor::from_hex("#8B5CF6"),
                round_size: true,
            },
            corners_square_options: Some(CornerSquareOptions {
                style: CornerSquareStyle::Rounded,
                color: SvgColor::from_hex("#7C3AED"),
            }),
            corners_dot_options: Some(CornerDotOptions {
                style: CornerDotStyle::Dot,
                color: SvgColor::from_hex("#6D28D9"),
            }),
            background_options: Some(BackgroundOptions {
                color: SvgColor::from_hex("#F5F3FF"),
                round: 0.1,
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "full_styled");
}

#[test]
fn rounded_with_image() {
    let qr = QRBuilder::new(URL).ecl(ECL::H).build().unwrap();
    let svg = to_svg_with_options(
        &qr,
        SvgOptions {
            size: 300,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Rounded,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            corners_square_options: Some(CornerSquareOptions {
                style: CornerSquareStyle::Rounded,
                color: SvgColor::from_hex("#000000"),
            }),
            corners_dot_options: Some(CornerDotOptions {
                style: CornerDotStyle::Dot,
                color: SvgColor::from_hex("#000000"),
            }),
            image_options: Some(ImageOptions {
                image: LOGO.into(),
                hide_background_dots: true,
                image_size: 0.25,
                margin: 0,
            }),
            ..Default::default()
        },
    );
    assert_scan(&svg, "rounded_with_image");
}

// ── Large QR ────────────────────────────────────────────────────────────────

#[test]
fn large_qr() {
    const LARGE_URL: &str =
        "This is a much longer string to test larger QR codes with more data modules";
    let large = QRBuilder::new(LARGE_URL).build().unwrap();
    let svg = to_svg_with_options(
        &large,
        SvgOptions {
            size: 500,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Square,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            ..Default::default()
        },
    );
    match scan(&svg) {
        Some(ref t) if t == LARGE_URL => {}
        Some(ref t) => panic!("large_qr: decoded '{t}', expected '{LARGE_URL}'"),
        None => panic!("large_qr: could not decode QR code"),
    }
}

// ── Small versions V01–V10 maxed out ────────────────────────────────────────
//
// Each test fills the version to its exact byte capacity for the given ECL,
// renders with each dot style, and asserts the scanner can read it back.
//
// Byte capacities (from QR spec / fast_qr version table):
//   V  | L   M   Q   H
//   01 | 17  14  11   7
//   02 | 32  26  20  14
//   03 | 53  42  32  24
//   04 | 78  62  46  34
//   05 |106  84  60  44
//   06 |134 106  74  58
//   07 |154 122  86  64
//   08 |192 152 108  84
//   09 |230 180 130  98
//   10 |271 213 151 119

fn byte_payload(len: usize) -> String {
    // Printable ASCII cycle, deterministic
    (0x20u8..=0x7e)
        .cycle()
        .take(len)
        .map(|b| b as char)
        .collect()
}

fn small_v_svg(version: Version, ecl: ECL, capacity: usize, style: DotStyle) -> (String, String) {
    let data = byte_payload(capacity);
    let qr = QRBuilder::new(data.as_bytes())
        .ecl(ecl)
        .mode(Mode::Byte)
        .version(version)
        .build()
        .expect("build failed");
    // Use higher resolution for small QR codes to ensure styled dots are scannable
    let size = match version {
        Version::V01 => 800,
        Version::V02 => 600,
        Version::V03 => 500,
        _ => 400,
    };
    let svg = to_svg_with_options(
        &qr,
        SvgOptions {
            size,
            margin: 4,
            dots_options: DotOptions {
                style,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            ..Default::default()
        },
    );
    (data, svg)
}

fn small_v_image_svg(version: Version, capacity: usize) -> (String, String) {
    // ECL::H + image overlay: hidden zone ≈ (version_modules * 0.2)² ≈ 4% of total → safe
    let data = byte_payload(capacity);
    let qr = QRBuilder::new(data.as_bytes())
        .ecl(ECL::H)
        .mode(Mode::Byte)
        .version(version)
        .build()
        .expect("build failed");
    // Use higher resolution for small QR codes to ensure styled dots are scannable
    let size = match version {
        Version::V01 => 800,
        Version::V02 => 600,
        Version::V03 => 500,
        _ => 400,
    };
    let svg = to_svg_with_options(
        &qr,
        SvgOptions {
            size,
            margin: 4,
            dots_options: DotOptions {
                style: DotStyle::Square,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            image_options: Some(ImageOptions {
                image: LOGO.into(),
                hide_background_dots: true,
                image_size: 0.2,
                margin: 0,
            }),
            ..Default::default()
        },
    );
    (data, svg)
}

macro_rules! small_v_tests {
    ($v:expr, $vname:ident, $l:expr, $m:expr, $q:expr, $h:expr) => {
        paste::paste! {
            #[test]
            fn [<$vname _byte_l_square>]() {
                let (data, svg) = small_v_svg($v, ECL::L, $l, DotStyle::Square);
                assert_scan_str(&svg, &data, stringify!([<$vname _byte_l_square>]));
            }
            #[test]
            fn [<$vname _byte_l_dots>]() {
                let (data, svg) = small_v_svg($v, ECL::L, $l, DotStyle::Dots);
                assert_scan_str(&svg, &data, stringify!([<$vname _byte_l_dots>]));
            }
            #[test]
            fn [<$vname _byte_l_rounded>]() {
                let (data, svg) = small_v_svg($v, ECL::L, $l, DotStyle::Rounded);
                assert_scan_str(&svg, &data, stringify!([<$vname _byte_l_rounded>]));
            }
            #[test]
            fn [<$vname _byte_h_square>]() {
                let (data, svg) = small_v_svg($v, ECL::H, $h, DotStyle::Square);
                assert_scan_str(&svg, &data, stringify!([<$vname _byte_h_square>]));
            }
            #[test]
            fn [<$vname _byte_h_rounded>]() {
                let (data, svg) = small_v_svg($v, ECL::H, $h, DotStyle::Rounded);
                assert_scan_str(&svg, &data, stringify!([<$vname _byte_h_rounded>]));
            }
            #[test]
            fn [<$vname _byte_h_image>]() {
                let (data, svg) = small_v_image_svg($v, $h);
                assert_scan_str(&svg, &data, stringify!([<$vname _byte_h_image>]));
            }
        }
    };
}

small_v_tests!(Version::V01, v01, 17, 14, 11, 7);
small_v_tests!(Version::V02, v02, 32, 26, 20, 14);
small_v_tests!(Version::V03, v03, 53, 42, 32, 24);
small_v_tests!(Version::V04, v04, 78, 62, 46, 34);
small_v_tests!(Version::V05, v05, 106, 84, 60, 44);
small_v_tests!(Version::V06, v06, 134, 106, 74, 58);
small_v_tests!(Version::V07, v07, 154, 122, 86, 64);
small_v_tests!(Version::V08, v08, 192, 152, 108, 84);
small_v_tests!(Version::V09, v09, 230, 180, 130, 98);
small_v_tests!(Version::V10, v10, 271, 213, 151, 119);

// ── Version 40 (maximum, 177×177 modules) ───────────────────────────────────
//
// Version 40 is the largest QR code. These tests verify rendering and scanning
// at maximum capacity for each encoding mode × ECL combination.
//
// Capacities at V40 (from the spec):
//   Numeric      L: 7089   M: 5596   Q: 3993   H: 3057
//   Alphanumeric L: 4296   M: 3391   Q: 2420   H: 1852
//   Byte         L: 2953   M: 2331   Q: 1663   H: 1273

fn assert_scan_str(svg: &str, expected: &str, label: &str) {
    match scan(svg) {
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

fn v40_svg(data: &str, ecl: ECL, mode: Mode, dot_style: DotStyle) -> String {
    let qr = QRBuilder::new(data.as_bytes())
        .ecl(ecl)
        .mode(mode)
        .version(Version::V40)
        .build()
        .expect("V40 build failed");
    assert_eq!(qr.size, 177, "V40 should be 177 modules");
    to_svg_with_options(
        &qr,
        SvgOptions {
            size: 1000, // large render for dense V40
            margin: 4,
            dots_options: DotOptions {
                style: dot_style,
                color: SvgColor::from_hex("#000000"),
                round_size: true,
            },
            ..Default::default()
        },
    )
}

// Numeric — L (7089 digits, max capacity)
#[test]
fn v40_numeric_l_max() {
    let data = "1234567890".repeat(709)[..7089].to_string(); // 7089 digits
    let svg = v40_svg(&data, ECL::L, Mode::Numeric, DotStyle::Square);
    assert_scan_str(&svg, &data, "v40_numeric_l_max");
}

// Numeric — H (3057 digits)
#[test]
fn v40_numeric_h_max() {
    let data = "9876543210".repeat(306)[..3057].to_string();
    let svg = v40_svg(&data, ECL::H, Mode::Numeric, DotStyle::Square);
    assert_scan_str(&svg, &data, "v40_numeric_h_max");
}

// Alphanumeric — L (4296 chars; charset: 0-9 A-Z space $%*+-./:)
#[test]
fn v40_alphanumeric_l_max() {
    let charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
    let data: String = charset.chars().cycle().take(4296).collect();
    let svg = v40_svg(&data, ECL::L, Mode::Alphanumeric, DotStyle::Square);
    assert_scan_str(&svg, &data, "v40_alphanumeric_l_max");
}

// Alphanumeric — H (1852 chars)
#[test]
fn v40_alphanumeric_h_max() {
    let charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 $%*+-./:";
    let data: String = charset.chars().cycle().take(1852).collect();
    let svg = v40_svg(&data, ECL::H, Mode::Alphanumeric, DotStyle::Square);
    assert_scan_str(&svg, &data, "v40_alphanumeric_h_max");
}

// Byte — L (2953 bytes, max capacity)
#[test]
fn v40_byte_l_max() {
    // Printable ASCII cycle (0x20–0x7E = 95 chars)
    let data: String = (0x20u8..=0x7e)
        .cycle()
        .take(2953)
        .map(|b| b as char)
        .collect();
    let svg = v40_svg(&data, ECL::L, Mode::Byte, DotStyle::Square);
    assert_scan_str(&svg, &data, "v40_byte_l_max");
}

// Byte — H (1273 bytes)
#[test]
fn v40_byte_h_max() {
    let data: String = (0x20u8..=0x7e)
        .cycle()
        .take(1273)
        .map(|b| b as char)
        .collect();
    let svg = v40_svg(&data, ECL::H, Mode::Byte, DotStyle::Square);
    assert_scan_str(&svg, &data, "v40_byte_h_max");
}

// V40 with non-square dot styles (stress-test the renderer at 177×177)
#[test]
fn v40_numeric_l_dots() {
    let data = "1234567890".repeat(709)[..7089].to_string();
    let svg = v40_svg(&data, ECL::L, Mode::Numeric, DotStyle::Dots);
    assert_scan_str(&svg, &data, "v40_numeric_l_dots");
}

#[test]
fn v40_numeric_l_rounded() {
    let data = "1234567890".repeat(709)[..7089].to_string();
    let svg = v40_svg(&data, ECL::L, Mode::Numeric, DotStyle::Rounded);
    assert_scan_str(&svg, &data, "v40_numeric_l_rounded");
}
