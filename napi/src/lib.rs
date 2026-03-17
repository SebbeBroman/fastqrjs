use fast_qr_core::{Mask, QRBuilder, QRCodeError, Shape, Version, ECL};
use napi::bindgen_prelude::*;
use napi_derive::napi;
use std::fmt;

// Re-export styled SVG types
use fast_qr_core::svg::{
    to_svg_with_options, BackgroundOptions, ColorStop, CornerDotOptions, CornerDotStyle,
    CornerSquareOptions, CornerSquareStyle, DotOptions, DotStyle, Gradient, GradientType,
    ImageOptions, SvgColor, SvgOptions,
};

fn parse_dot_style(style: &str) -> DotStyle {
    match style.to_lowercase().as_str() {
        "dots" | "circle" => DotStyle::Dots,
        "square-rounded" => DotStyle::SquareRounded,
        "rounded" => DotStyle::Rounded,
        _ => DotStyle::Square,
    }
}

fn shape_to_dot_style(shape: Shape) -> DotStyle {
    match shape {
        Shape::Circle => DotStyle::Dots,
        Shape::RoundedSquare => DotStyle::Rounded,
        _ => DotStyle::Square,
    }
}

fn parse_corner_square_style(style: &str) -> CornerSquareStyle {
    match style.to_lowercase().as_str() {
        "dot" | "circle" => CornerSquareStyle::Dot,
        "rounded" => CornerSquareStyle::Rounded,
        _ => CornerSquareStyle::Square,
    }
}

fn parse_corner_dot_style(style: &str) -> CornerDotStyle {
    match style.to_lowercase().as_str() {
        "dot" | "circle" => CornerDotStyle::Dot,
        _ => CornerDotStyle::Square,
    }
}

fn parse_gradient_type(gradient_type: &str) -> GradientType {
    match gradient_type.to_lowercase().as_str() {
        "radial" => GradientType::Radial,
        _ => GradientType::Linear,
    }
}

fn parse_color_from_options(
    color: Option<&String>,
    gradient_type: Option<&String>,
    gradient_rotation: Option<f64>,
    gradient_stops: Option<&String>,
) -> Option<SvgColor> {
    if let Some(gt) = gradient_type {
        if let Some(stops_json) = gradient_stops {
            // Parse JSON array of [[offset, color], ...]
            if let Ok(stops_array) = serde_json::from_str::<Vec<Vec<serde_json::Value>>>(stops_json)
            {
                let stops: Vec<ColorStop> = stops_array
                    .into_iter()
                    .filter_map(|pair| {
                        if pair.len() == 2 {
                            let offset = pair[0].as_f64()?;
                            let color = pair[1].as_str()?.to_string();
                            Some(ColorStop { offset, color })
                        } else {
                            None
                        }
                    })
                    .collect();

                if !stops.is_empty() {
                    return Some(SvgColor::Gradient(Gradient {
                        gradient_type: parse_gradient_type(gt),
                        rotation: gradient_rotation.unwrap_or(0.0),
                        color_stops: stops,
                    }));
                }
            }
        }
    }

    if let Some(color) = color {
        return Some(SvgColor::Solid(color.clone()));
    }

    None
}

#[derive(Debug)]
struct QRError(String);

impl fmt::Display for QRError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.0)
    }
}

impl From<QRCodeError> for QRError {
    fn from(e: QRCodeError) -> Self {
        QRError(format!("QRCode error: {:?}", e))
    }
}

impl From<QRError> for Error {
    fn from(e: QRError) -> Self {
        Error::new(Status::GenericFailure, e.0)
    }
}

#[napi(object)]
#[derive(Debug, Clone)]
pub struct QROptions {
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub margin: Option<u32>,
    pub shape: Option<String>,
    pub ecl: Option<String>,
    pub version: Option<u32>,
    pub mask: Option<u8>,
    pub color_dark: Option<String>,
    pub color_light: Option<String>,
}

impl Default for QROptions {
    fn default() -> Self {
        Self {
            width: Some(200),
            height: Some(200),
            margin: Some(4),
            shape: Some("square".to_string()),
            ecl: None,
            version: None,
            mask: None,
            color_dark: None,
            color_light: None,
        }
    }
}

fn parse_shape(shape: &str) -> Shape {
    match shape.to_lowercase().as_str() {
        "circle" => Shape::Circle,
        "rounded" => Shape::RoundedSquare,
        _ => Shape::Square,
    }
}

fn parse_ecl(ecl: &str) -> ECL {
    match ecl.to_lowercase().as_str() {
        "l" | "low" => ECL::L,
        "q" | "quartile" => ECL::Q,
        "h" | "high" => ECL::H,
        _ => ECL::M,
    }
}

#[rustfmt::skip]
fn parse_version(version: u32) -> Option<Version> {
    use Version::*;
    [
        V01, V02, V03, V04, V05, V06, V07, V08, V09, V10, V11, V12, V13, V14,
        V15, V16, V17, V18, V19, V20, V21, V22, V23, V24, V25, V26, V27, V28,
        V29, V30, V31, V32, V33, V34, V35, V36, V37, V38, V39, V40,
    ]
    .get(version.checked_sub(1)? as usize)
    .copied()
}

fn parse_mask(mask: u8) -> Option<Mask> {
    match mask {
        0 => Some(Mask::Checkerboard),
        1 => Some(Mask::HorizontalLines),
        2 => Some(Mask::VerticalLines),
        3 => Some(Mask::DiagonalLines),
        4 => Some(Mask::LargeCheckerboard),
        5 => Some(Mask::Fields),
        6 => Some(Mask::Diamonds),
        7 => Some(Mask::Meadow),
        _ => None,
    }
}

#[napi]
pub fn generate_qr_svg(content: String, options: Option<QROptions>) -> Result<String> {
    let opts = options.unwrap_or_default();

    let mut builder = QRBuilder::new(content);

    if let Some(ref ecl) = opts.ecl {
        builder.ecl(parse_ecl(ecl));
    }
    if let Some(version) = opts.version {
        if let Some(v) = parse_version(version) {
            builder.version(v);
        }
    }
    if let Some(mask) = opts.mask {
        if let Some(m) = parse_mask(mask) {
            builder.mask(m);
        }
    }

    let qrcode = builder.build().map_err(QRError::from)?;

    let shape = opts
        .shape
        .as_ref()
        .map(|s| parse_shape(s))
        .unwrap_or(Shape::Square);

    // Build SVG using our internal svg module
    let svg_options = SvgOptions {
        size: opts.width.unwrap_or(200),
        margin: opts.margin.unwrap_or(4),
        dots_options: DotOptions {
            style: shape_to_dot_style(shape),
            color: opts
                .color_dark
                .as_ref()
                .map(|c| SvgColor::Solid(c.clone()))
                .unwrap_or_else(|| SvgColor::from_hex("#000000")),
            round_size: true,
        },
        background_options: opts.color_light.as_ref().map(|c| BackgroundOptions {
            color: SvgColor::Solid(c.clone()),
            round: 0.0,
        }),
        ..Default::default()
    };

    Ok(to_svg_with_options(&qrcode, svg_options))
}

#[napi]
pub fn generate_qr_matrix(content: String, options: Option<QROptions>) -> Result<Vec<Vec<bool>>> {
    let opts = options.unwrap_or_default();

    let mut builder = QRBuilder::new(content);
    if let Some(ref ecl) = opts.ecl {
        builder.ecl(parse_ecl(ecl));
    }
    if let Some(version) = opts.version {
        if let Some(v) = parse_version(version) {
            builder.version(v);
        }
    }
    if let Some(mask) = opts.mask {
        if let Some(m) = parse_mask(mask) {
            builder.mask(m);
        }
    }

    let qrcode = builder.build().map_err(QRError::from)?;

    let mut matrix = Vec::new();
    for y in 0..qrcode.size {
        let row = &qrcode[y];
        let row_data: Vec<bool> = row.iter().map(|module| module.value()).collect();
        matrix.push(row_data);
    }

    Ok(matrix)
}

#[napi]
pub fn generate_qr_unicode(content: String, options: Option<QROptions>) -> Result<String> {
    let opts = options.unwrap_or_default();

    let mut builder = QRBuilder::new(content);
    if let Some(ref ecl) = opts.ecl {
        builder.ecl(parse_ecl(ecl));
    }
    if let Some(version) = opts.version {
        if let Some(v) = parse_version(version) {
            builder.version(v);
        }
    }
    if let Some(mask) = opts.mask {
        if let Some(m) = parse_mask(mask) {
            builder.mask(m);
        }
    }

    let qrcode = builder.build().map_err(QRError::from)?;
    Ok(qrcode.to_str())
}

#[napi(object)]
#[derive(Debug, Clone)]
pub struct PngOptions {
    pub scale: Option<u32>,
    pub quiet_zone: Option<u32>,
    pub ecl: Option<String>,
    pub version: Option<u32>,
    pub mask: Option<u8>,
    pub width: Option<u32>,
    pub color_dark: Option<String>,
    pub color_light: Option<String>,
}

impl Default for PngOptions {
    fn default() -> Self {
        Self {
            scale: Some(10),
            quiet_zone: Some(4),
            ecl: None,
            version: None,
            mask: None,
            width: None,
            color_dark: None,
            color_light: None,
        }
    }
}

#[napi]
pub fn generate_qr_png(content: String, options: Option<PngOptions>) -> Result<Buffer> {
    let opts = options.unwrap_or_default();

    let mut builder = QRBuilder::new(content);
    if let Some(ref ecl) = opts.ecl {
        builder.ecl(parse_ecl(ecl));
    }
    if let Some(version) = opts.version {
        if let Some(v) = parse_version(version) {
            builder.version(v);
        }
    }
    if let Some(mask) = opts.mask {
        if let Some(m) = parse_mask(mask) {
            builder.mask(m);
        }
    }

    let qrcode = builder.build().map_err(QRError::from)?;

    let module_count = qrcode.size as u32;
    let quiet_zone = opts.quiet_zone.unwrap_or(4);

    // Calculate scale from width if provided, otherwise use scale option
    let scale = if let Some(width) = opts.width {
        let image_modules = module_count + quiet_zone * 2;
        (width + image_modules - 1) / image_modules // Ceiling division
    } else {
        opts.scale.unwrap_or(10)
    };

    let color_dark = opts.color_dark.as_deref();
    let color_light = opts.color_light.as_deref();

    let png_bytes =
        fast_qr_core::encode_png_with_colors(&qrcode, scale, quiet_zone, color_dark, color_light);

    Ok(Buffer::from(png_bytes))
}

#[napi]
pub fn generate_qr_png_data_uri(content: String, options: Option<PngOptions>) -> Result<String> {
    let opts = options.unwrap_or_default();

    let mut builder = QRBuilder::new(content);
    if let Some(ref ecl) = opts.ecl {
        builder.ecl(parse_ecl(ecl));
    }
    if let Some(version) = opts.version {
        if let Some(v) = parse_version(version) {
            builder.version(v);
        }
    }
    if let Some(mask) = opts.mask {
        if let Some(m) = parse_mask(mask) {
            builder.mask(m);
        }
    }

    let qrcode = builder.build().map_err(QRError::from)?;

    let module_count = qrcode.size as u32;
    let quiet_zone = opts.quiet_zone.unwrap_or(4);

    // Calculate scale from width if provided, otherwise use scale option
    let scale = if let Some(width) = opts.width {
        let image_modules = module_count + quiet_zone * 2;
        (width + image_modules - 1) / image_modules // Ceiling division
    } else {
        opts.scale.unwrap_or(10)
    };

    let color_dark = opts.color_dark.as_deref();
    let color_light = opts.color_light.as_deref();

    let data_uri = fast_qr_core::encode_png_to_data_uri_with_colors(
        &qrcode,
        scale,
        quiet_zone,
        color_dark,
        color_light,
    );

    Ok(data_uri)
}

#[napi(object)]
#[derive(Debug, Clone)]
pub struct StyledQROptions {
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub margin: Option<u32>,

    // Dot styling
    pub dots_type: Option<String>,
    pub dots_color: Option<String>,
    pub dots_gradient_type: Option<String>,
    pub dots_gradient_rotation: Option<f64>,
    pub dots_gradient_stops: Option<String>,

    // Corner square styling
    pub corners_square_type: Option<String>,
    pub corners_square_color: Option<String>,
    pub corners_square_gradient_type: Option<String>,
    pub corners_square_gradient_rotation: Option<f64>,
    pub corners_square_gradient_stops: Option<String>,

    // Corner dot styling
    pub corners_dot_type: Option<String>,
    pub corners_dot_color: Option<String>,
    pub corners_dot_gradient_type: Option<String>,
    pub corners_dot_gradient_rotation: Option<f64>,
    pub corners_dot_gradient_stops: Option<String>,

    // Background styling
    pub background_color: Option<String>,
    pub background_gradient_type: Option<String>,
    pub background_gradient_rotation: Option<f64>,
    pub background_gradient_stops: Option<String>,
    pub background_round: Option<f64>,

    // Image options
    pub image_source: Option<String>,
    pub image_size: Option<f64>,
    pub image_margin: Option<u32>,

    // QR options
    pub ecl: Option<String>,
    pub version: Option<u32>,
    pub mask: Option<u8>,
}

#[napi]
pub fn generate_qr_styled_svg(content: String, options: Option<StyledQROptions>) -> Result<String> {
    let opts = options.unwrap_or(StyledQROptions {
        width: None,
        height: None,
        margin: None,
        dots_type: None,
        dots_color: None,
        dots_gradient_type: None,
        dots_gradient_rotation: None,
        dots_gradient_stops: None,
        corners_square_type: None,
        corners_square_color: None,
        corners_square_gradient_type: None,
        corners_square_gradient_rotation: None,
        corners_square_gradient_stops: None,
        corners_dot_type: None,
        corners_dot_color: None,
        corners_dot_gradient_type: None,
        corners_dot_gradient_rotation: None,
        corners_dot_gradient_stops: None,
        background_color: None,
        background_gradient_type: None,
        background_gradient_rotation: None,
        background_gradient_stops: None,
        background_round: None,
        image_source: None,
        image_size: None,
        image_margin: None,
        ecl: None,
        version: None,
        mask: None,
    });

    let mut builder = QRBuilder::new(content);
    if let Some(ref ecl) = opts.ecl {
        builder.ecl(parse_ecl(ecl));
    }
    if let Some(version) = opts.version {
        if let Some(v) = parse_version(version) {
            builder.version(v);
        }
    }
    if let Some(mask) = opts.mask {
        if let Some(m) = parse_mask(mask) {
            builder.mask(m);
        }
    }

    let qrcode = builder.build().map_err(QRError::from)?;

    let svg_options = SvgOptions {
        size: opts.width.unwrap_or(300),
        margin: opts.margin.unwrap_or(4),
        dots_options: DotOptions {
            style: opts
                .dots_type
                .as_ref()
                .map(|s| parse_dot_style(s))
                .unwrap_or(DotStyle::Square),
            color: parse_color_from_options(
                opts.dots_color.as_ref(),
                opts.dots_gradient_type.as_ref(),
                opts.dots_gradient_rotation,
                opts.dots_gradient_stops.as_ref(),
            )
            .unwrap_or_else(|| SvgColor::from_hex("#000000")),
            round_size: true,
        },
        corners_square_options: if opts.corners_square_type.is_some()
            || opts.corners_square_color.is_some()
            || opts.corners_square_gradient_type.is_some()
        {
            Some(CornerSquareOptions {
                style: opts
                    .corners_square_type
                    .as_ref()
                    .map(|s| parse_corner_square_style(s))
                    .unwrap_or(CornerSquareStyle::Square),
                color: parse_color_from_options(
                    opts.corners_square_color.as_ref(),
                    opts.corners_square_gradient_type.as_ref(),
                    opts.corners_square_gradient_rotation,
                    opts.corners_square_gradient_stops.as_ref(),
                )
                .unwrap_or_else(|| SvgColor::from_hex("#000000")),
            })
        } else {
            None
        },
        corners_dot_options: if opts.corners_dot_type.is_some()
            || opts.corners_dot_color.is_some()
            || opts.corners_dot_gradient_type.is_some()
        {
            Some(CornerDotOptions {
                style: opts
                    .corners_dot_type
                    .as_ref()
                    .map(|s| parse_corner_dot_style(s))
                    .unwrap_or(CornerDotStyle::Square),
                color: parse_color_from_options(
                    opts.corners_dot_color.as_ref(),
                    opts.corners_dot_gradient_type.as_ref(),
                    opts.corners_dot_gradient_rotation,
                    opts.corners_dot_gradient_stops.as_ref(),
                )
                .unwrap_or_else(|| SvgColor::from_hex("#000000")),
            })
        } else {
            None
        },
        background_options: if opts.background_color.is_some()
            || opts.background_gradient_type.is_some()
        {
            Some(BackgroundOptions {
                color: parse_color_from_options(
                    opts.background_color.as_ref(),
                    opts.background_gradient_type.as_ref(),
                    opts.background_gradient_rotation,
                    opts.background_gradient_stops.as_ref(),
                )
                .unwrap_or_else(|| SvgColor::from_hex("#FFFFFF")),
                round: opts.background_round.unwrap_or(0.0),
            })
        } else {
            None
        },
        image_options: if let Some(source) = &opts.image_source {
            Some(ImageOptions {
                image: source.clone(),
                hide_background_dots: true,
                image_size: opts.image_size.unwrap_or(0.4),
                margin: opts.image_margin.unwrap_or(0),
            })
        } else {
            None
        },
        ..Default::default()
    };

    Ok(to_svg_with_options(&qrcode, svg_options))
}
