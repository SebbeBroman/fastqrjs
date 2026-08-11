use fast_qr_core::{Mask, QRBuilder, Version, ECL};
#[cfg(feature = "svg")]
use fast_qr_core::Shape;
use wasm_bindgen::prelude::*;

// Re-export styled SVG types
#[cfg(any(feature = "svg", feature = "styled"))]
use fast_qr_core::svg::{
    to_svg_with_options, BackgroundOptions, ColorStop, CornerDotOptions, CornerDotStyle,
    CornerSquareOptions, CornerSquareStyle, DotOptions, DotStyle, Gradient, GradientType,
    ImageOptions, SvgColor, SvgOptions,
};

#[cfg(feature = "styled")]
fn parse_dot_style(style: &str) -> DotStyle {
    match style.to_lowercase().as_str() {
        "dots" | "circle" => DotStyle::Dots,
        "square-rounded" => DotStyle::SquareRounded,
        "rounded" => DotStyle::Rounded,
        _ => DotStyle::Square,
    }
}

#[cfg(feature = "svg")]
fn shape_to_dot_style(shape: Shape) -> DotStyle {
    match shape {
        Shape::Circle => DotStyle::Dots,
        Shape::RoundedSquare => DotStyle::Rounded,
        _ => DotStyle::Square,
    }
}

#[cfg(feature = "styled")]
fn parse_corner_square_style(style: &str) -> CornerSquareStyle {
    match style.to_lowercase().as_str() {
        "dot" | "circle" => CornerSquareStyle::Dot,
        "rounded" => CornerSquareStyle::Rounded,
        _ => CornerSquareStyle::Square,
    }
}

#[cfg(feature = "styled")]
fn parse_corner_dot_style(style: &str) -> CornerDotStyle {
    match style.to_lowercase().as_str() {
        "dot" | "circle" => CornerDotStyle::Dot,
        _ => CornerDotStyle::Square,
    }
}

#[cfg(feature = "styled")]
fn parse_gradient_type(gradient_type: &str) -> GradientType {
    match gradient_type.to_lowercase().as_str() {
        "radial" => GradientType::Radial,
        _ => GradientType::Linear,
    }
}

#[wasm_bindgen]
#[cfg(feature = "svg")]
pub struct QROptions {
    width: Option<u32>,
    height: Option<u32>,
    margin: Option<u32>,
    shape: Option<String>,
    ecl: Option<String>,
    version: Option<u32>,
    mask: Option<u8>,
    color_dark: Option<String>,
    color_light: Option<String>,
}

#[wasm_bindgen]
#[cfg(feature = "svg")]
impl QROptions {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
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

    #[wasm_bindgen(getter)]
    pub fn width(&self) -> Option<u32> {
        self.width
    }

    #[wasm_bindgen(setter)]
    pub fn set_width(&mut self, width: u32) {
        self.width = Some(width);
    }

    #[wasm_bindgen(getter)]
    pub fn height(&self) -> Option<u32> {
        self.height
    }

    #[wasm_bindgen(setter)]
    pub fn set_height(&mut self, height: u32) {
        self.height = Some(height);
    }

    #[wasm_bindgen(getter)]
    pub fn margin(&self) -> Option<u32> {
        self.margin
    }

    #[wasm_bindgen(setter)]
    pub fn set_margin(&mut self, margin: u32) {
        self.margin = Some(margin);
    }

    #[wasm_bindgen(getter)]
    pub fn shape(&self) -> Option<String> {
        self.shape.clone()
    }

    #[wasm_bindgen(setter)]
    pub fn set_shape(&mut self, shape: String) {
        self.shape = Some(shape);
    }

    #[wasm_bindgen(getter)]
    pub fn ecl(&self) -> Option<String> {
        self.ecl.clone()
    }

    #[wasm_bindgen(setter)]
    pub fn set_ecl(&mut self, ecl: String) {
        self.ecl = Some(ecl);
    }

    #[wasm_bindgen(getter)]
    pub fn version(&self) -> Option<u32> {
        self.version
    }

    #[wasm_bindgen(setter)]
    pub fn set_version(&mut self, version: u32) {
        self.version = Some(version);
    }

    #[wasm_bindgen(getter)]
    pub fn mask(&self) -> Option<u8> {
        self.mask
    }

    #[wasm_bindgen(setter)]
    pub fn set_mask(&mut self, mask: u8) {
        self.mask = Some(mask);
    }

    #[wasm_bindgen(getter)]
    pub fn color_dark(&self) -> Option<String> {
        self.color_dark.clone()
    }

    #[wasm_bindgen(setter)]
    pub fn set_color_dark(&mut self, color: String) {
        self.color_dark = Some(color);
    }

    #[wasm_bindgen(getter)]
    pub fn color_light(&self) -> Option<String> {
        self.color_light.clone()
    }

    #[wasm_bindgen(setter)]
    pub fn set_color_light(&mut self, color: String) {
        self.color_light = Some(color);
    }
}

#[wasm_bindgen]
#[cfg(feature = "png")]
pub struct PngOptions {
    scale: Option<u32>,
    quiet_zone: Option<u32>,
    ecl: Option<String>,
    version: Option<u32>,
    mask: Option<u8>,
    width: Option<u32>,
    color_dark: Option<String>,
    color_light: Option<String>,
}

#[wasm_bindgen]
#[cfg(feature = "png")]
impl PngOptions {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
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

    #[wasm_bindgen(getter)]
    pub fn scale(&self) -> Option<u32> {
        self.scale
    }

    #[wasm_bindgen(setter)]
    pub fn set_scale(&mut self, scale: u32) {
        self.scale = Some(scale);
    }

    #[wasm_bindgen(getter)]
    pub fn quiet_zone(&self) -> Option<u32> {
        self.quiet_zone
    }

    #[wasm_bindgen(setter)]
    pub fn set_quiet_zone(&mut self, quiet_zone: u32) {
        self.quiet_zone = Some(quiet_zone);
    }

    #[wasm_bindgen(getter)]
    pub fn ecl(&self) -> Option<String> {
        self.ecl.clone()
    }

    #[wasm_bindgen(setter)]
    pub fn set_ecl(&mut self, ecl: String) {
        self.ecl = Some(ecl);
    }

    #[wasm_bindgen(getter)]
    pub fn version(&self) -> Option<u32> {
        self.version
    }

    #[wasm_bindgen(setter)]
    pub fn set_version(&mut self, version: u32) {
        self.version = Some(version);
    }

    #[wasm_bindgen(getter)]
    pub fn mask(&self) -> Option<u8> {
        self.mask
    }

    #[wasm_bindgen(setter)]
    pub fn set_mask(&mut self, mask: u8) {
        self.mask = Some(mask);
    }

    #[wasm_bindgen(getter)]
    pub fn width(&self) -> Option<u32> {
        self.width
    }

    #[wasm_bindgen(setter)]
    pub fn set_width(&mut self, width: u32) {
        self.width = Some(width);
    }

    #[wasm_bindgen(getter)]
    pub fn color_dark(&self) -> Option<String> {
        self.color_dark.clone()
    }

    #[wasm_bindgen(setter)]
    pub fn set_color_dark(&mut self, color: String) {
        self.color_dark = Some(color);
    }

    #[wasm_bindgen(getter)]
    pub fn color_light(&self) -> Option<String> {
        self.color_light.clone()
    }

    #[wasm_bindgen(setter)]
    pub fn set_color_light(&mut self, color: String) {
        self.color_light = Some(color);
    }
}

#[cfg(feature = "svg")]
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

#[wasm_bindgen]
#[cfg(feature = "svg")]
pub fn generate_qr_svg(content: &str, options: &QROptions) -> Result<String, JsValue> {
    let mut builder = QRBuilder::new(content.to_string());

    if let Some(ref ecl) = options.ecl {
        builder.ecl(parse_ecl(ecl));
    }
    if let Some(version) = options.version {
        if let Some(v) = parse_version(version) {
            builder.version(v);
        }
    }
    if let Some(mask) = options.mask {
        if let Some(m) = parse_mask(mask) {
            builder.mask(m);
        }
    }

    let qrcode = builder
        .build()
        .map_err(|e| JsValue::from_str(&format!("{:?}", e)))?;

    let shape = options
        .shape
        .as_ref()
        .map(|s| parse_shape(s))
        .unwrap_or(Shape::Square);

    // Build SVG using our internal svg module
    let svg_options = SvgOptions {
        size: options.width.unwrap_or(200),
        margin: options.margin.unwrap_or(4),
        dots_options: DotOptions {
            style: shape_to_dot_style(shape),
            color: options
                .color_dark
                .as_ref()
                .map(|c| SvgColor::Solid(c.clone()))
                .unwrap_or_else(|| SvgColor::from_hex("#000000")),
            round_size: true,
        },
        background_options: options.color_light.as_ref().map(|c| BackgroundOptions {
            color: SvgColor::Solid(c.clone()),
            round: 0.0,
        }),
        ..Default::default()
    };

    Ok(to_svg_with_options(&qrcode, svg_options))
}

#[wasm_bindgen]
pub fn generate_qr_matrix(content: &str) -> Result<js_sys::Array, JsValue> {
    let qrcode = QRBuilder::new(content.to_string())
        .build()
        .map_err(|e| JsValue::from_str(&format!("{:?}", e)))?;

    let matrix = js_sys::Array::new();
    for y in 0..qrcode.size {
        let row = &qrcode[y];
        let row_array = js_sys::Array::new();
        for module in row.iter() {
            row_array.push(&JsValue::from_bool(module.value()));
        }
        matrix.push(&row_array);
    }

    Ok(matrix)
}

#[wasm_bindgen]
pub fn generate_qr_unicode(content: &str) -> Result<String, JsValue> {
    let qrcode = QRBuilder::new(content.to_string())
        .build()
        .map_err(|e| JsValue::from_str(&format!("{:?}", e)))?;

    Ok(qrcode.to_str())
}

#[wasm_bindgen]
#[cfg(feature = "png")]
pub fn generate_qr_png(content: &str, options: &PngOptions) -> Result<js_sys::Uint8Array, JsValue> {
    let mut builder = QRBuilder::new(content.to_string());

    if let Some(ref ecl) = options.ecl {
        builder.ecl(parse_ecl(ecl));
    }
    if let Some(version) = options.version {
        if let Some(v) = parse_version(version) {
            builder.version(v);
        }
    }
    if let Some(mask) = options.mask {
        if let Some(m) = parse_mask(mask) {
            builder.mask(m);
        }
    }

    let qrcode = builder
        .build()
        .map_err(|e| JsValue::from_str(&format!("{:?}", e)))?;

    let module_count = qrcode.size as u32;
    let quiet_zone = options.quiet_zone.unwrap_or(4);

    // Calculate scale from width if provided, otherwise use scale option
    let scale = if let Some(width) = options.width {
        let image_modules = module_count + quiet_zone * 2;
        (width + image_modules - 1) / image_modules // Ceiling division
    } else {
        options.scale.unwrap_or(10)
    };

    let color_dark = options.color_dark.as_deref();
    let color_light = options.color_light.as_deref();

    let png_bytes =
        fast_qr_core::encode_png_with_colors(&qrcode, scale, quiet_zone, color_dark, color_light);

    let array = js_sys::Uint8Array::new_with_length(png_bytes.len() as u32);
    for (i, byte) in png_bytes.iter().enumerate() {
        array.set_index(i as u32, *byte);
    }

    Ok(array)
}

#[wasm_bindgen]
#[cfg(feature = "png")]
pub fn generate_qr_png_data_uri(content: &str, options: &PngOptions) -> Result<String, JsValue> {
    let mut builder = QRBuilder::new(content.to_string());

    if let Some(ref ecl) = options.ecl {
        builder.ecl(parse_ecl(ecl));
    }
    if let Some(version) = options.version {
        if let Some(v) = parse_version(version) {
            builder.version(v);
        }
    }
    if let Some(mask) = options.mask {
        if let Some(m) = parse_mask(mask) {
            builder.mask(m);
        }
    }

    let qrcode = builder
        .build()
        .map_err(|e| JsValue::from_str(&format!("{:?}", e)))?;

    let module_count = qrcode.size as u32;
    let quiet_zone = options.quiet_zone.unwrap_or(4);

    // Calculate scale from width if provided, otherwise use scale option
    let scale = if let Some(width) = options.width {
        let image_modules = module_count + quiet_zone * 2;
        (width + image_modules - 1) / image_modules // Ceiling division
    } else {
        options.scale.unwrap_or(10)
    };

    let color_dark = options.color_dark.as_deref();
    let color_light = options.color_light.as_deref();

    let data_uri = fast_qr_core::encode_png_to_data_uri_with_colors(
        &qrcode,
        scale,
        quiet_zone,
        color_dark,
        color_light,
    );

    Ok(data_uri)
}

#[wasm_bindgen]
#[cfg(feature = "styled")]
pub struct StyledQROptions {
    width: Option<u32>,
    height: Option<u32>,
    margin: Option<u32>,

    // Dot styling
    dots_type: Option<String>,
    dots_color: Option<String>,
    dots_gradient_type: Option<String>,
    dots_gradient_rotation: Option<f64>,
    dots_gradient_stops: Option<String>, // JSON array of {offset, color}

    // Corner square styling
    corners_square_type: Option<String>,
    corners_square_color: Option<String>,
    corners_square_gradient_type: Option<String>,
    corners_square_gradient_rotation: Option<f64>,
    corners_square_gradient_stops: Option<String>,

    // Corner dot styling
    corners_dot_type: Option<String>,
    corners_dot_color: Option<String>,
    corners_dot_gradient_type: Option<String>,
    corners_dot_gradient_rotation: Option<f64>,
    corners_dot_gradient_stops: Option<String>,

    // Background styling
    background_color: Option<String>,
    background_gradient_type: Option<String>,
    background_gradient_rotation: Option<f64>,
    background_gradient_stops: Option<String>,
    background_round: Option<f64>,

    // Image options
    image_source: Option<String>,
    image_size: Option<f64>,
    image_margin: Option<u32>,

    // QR options
    ecl: Option<String>,
    version: Option<u32>,
    mask: Option<u8>,
}

#[wasm_bindgen]
#[cfg(feature = "styled")]
impl StyledQROptions {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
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
        }
    }

    // Width and Height
    #[wasm_bindgen(getter)]
    pub fn width(&self) -> Option<u32> {
        self.width
    }
    #[wasm_bindgen(setter)]
    pub fn set_width(&mut self, v: u32) {
        self.width = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn height(&self) -> Option<u32> {
        self.height
    }
    #[wasm_bindgen(setter)]
    pub fn set_height(&mut self, v: u32) {
        self.height = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn margin(&self) -> Option<u32> {
        self.margin
    }
    #[wasm_bindgen(setter)]
    pub fn set_margin(&mut self, v: u32) {
        self.margin = Some(v);
    }

    // Dot options
    #[wasm_bindgen(getter)]
    pub fn dots_type(&self) -> Option<String> {
        self.dots_type.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_dots_type(&mut self, v: String) {
        self.dots_type = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn dots_color(&self) -> Option<String> {
        self.dots_color.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_dots_color(&mut self, v: String) {
        self.dots_color = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn dots_gradient_type(&self) -> Option<String> {
        self.dots_gradient_type.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_dots_gradient_type(&mut self, v: String) {
        self.dots_gradient_type = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn dots_gradient_rotation(&self) -> Option<f64> {
        self.dots_gradient_rotation
    }
    #[wasm_bindgen(setter)]
    pub fn set_dots_gradient_rotation(&mut self, v: f64) {
        self.dots_gradient_rotation = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn dots_gradient_stops(&self) -> Option<String> {
        self.dots_gradient_stops.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_dots_gradient_stops(&mut self, v: String) {
        self.dots_gradient_stops = Some(v);
    }

    // Corner square options
    #[wasm_bindgen(getter)]
    pub fn corners_square_type(&self) -> Option<String> {
        self.corners_square_type.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_corners_square_type(&mut self, v: String) {
        self.corners_square_type = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn corners_square_color(&self) -> Option<String> {
        self.corners_square_color.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_corners_square_color(&mut self, v: String) {
        self.corners_square_color = Some(v);
    }

    // Corner dot options
    #[wasm_bindgen(getter)]
    pub fn corners_dot_type(&self) -> Option<String> {
        self.corners_dot_type.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_corners_dot_type(&mut self, v: String) {
        self.corners_dot_type = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn corners_dot_color(&self) -> Option<String> {
        self.corners_dot_color.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_corners_dot_color(&mut self, v: String) {
        self.corners_dot_color = Some(v);
    }

    // Background options
    #[wasm_bindgen(getter)]
    pub fn background_color(&self) -> Option<String> {
        self.background_color.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_background_color(&mut self, v: String) {
        self.background_color = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn background_round(&self) -> Option<f64> {
        self.background_round
    }
    #[wasm_bindgen(setter)]
    pub fn set_background_round(&mut self, v: f64) {
        self.background_round = Some(v);
    }

    // Corners square gradient options
    #[wasm_bindgen(getter)]
    pub fn corners_square_gradient_type(&self) -> Option<String> {
        self.corners_square_gradient_type.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_corners_square_gradient_type(&mut self, v: String) {
        self.corners_square_gradient_type = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn corners_square_gradient_rotation(&self) -> Option<f64> {
        self.corners_square_gradient_rotation
    }
    #[wasm_bindgen(setter)]
    pub fn set_corners_square_gradient_rotation(&mut self, v: f64) {
        self.corners_square_gradient_rotation = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn corners_square_gradient_stops(&self) -> Option<String> {
        self.corners_square_gradient_stops.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_corners_square_gradient_stops(&mut self, v: String) {
        self.corners_square_gradient_stops = Some(v);
    }

    // Corners dot gradient options
    #[wasm_bindgen(getter)]
    pub fn corners_dot_gradient_type(&self) -> Option<String> {
        self.corners_dot_gradient_type.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_corners_dot_gradient_type(&mut self, v: String) {
        self.corners_dot_gradient_type = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn corners_dot_gradient_rotation(&self) -> Option<f64> {
        self.corners_dot_gradient_rotation
    }
    #[wasm_bindgen(setter)]
    pub fn set_corners_dot_gradient_rotation(&mut self, v: f64) {
        self.corners_dot_gradient_rotation = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn corners_dot_gradient_stops(&self) -> Option<String> {
        self.corners_dot_gradient_stops.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_corners_dot_gradient_stops(&mut self, v: String) {
        self.corners_dot_gradient_stops = Some(v);
    }

    // Background gradient options
    #[wasm_bindgen(getter)]
    pub fn background_gradient_type(&self) -> Option<String> {
        self.background_gradient_type.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_background_gradient_type(&mut self, v: String) {
        self.background_gradient_type = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn background_gradient_rotation(&self) -> Option<f64> {
        self.background_gradient_rotation
    }
    #[wasm_bindgen(setter)]
    pub fn set_background_gradient_rotation(&mut self, v: f64) {
        self.background_gradient_rotation = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn background_gradient_stops(&self) -> Option<String> {
        self.background_gradient_stops.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_background_gradient_stops(&mut self, v: String) {
        self.background_gradient_stops = Some(v);
    }

    // Image options
    #[wasm_bindgen(getter)]
    pub fn image_source(&self) -> Option<String> {
        self.image_source.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_image_source(&mut self, v: String) {
        self.image_source = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn image_size(&self) -> Option<f64> {
        self.image_size
    }
    #[wasm_bindgen(setter)]
    pub fn set_image_size(&mut self, v: f64) {
        self.image_size = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn image_margin(&self) -> Option<u32> {
        self.image_margin
    }
    #[wasm_bindgen(setter)]
    pub fn set_image_margin(&mut self, v: u32) {
        self.image_margin = Some(v);
    }

    // QR options
    #[wasm_bindgen(getter)]
    pub fn ecl(&self) -> Option<String> {
        self.ecl.clone()
    }
    #[wasm_bindgen(setter)]
    pub fn set_ecl(&mut self, v: String) {
        self.ecl = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn version(&self) -> Option<u32> {
        self.version
    }
    #[wasm_bindgen(setter)]
    pub fn set_version(&mut self, v: u32) {
        self.version = Some(v);
    }

    #[wasm_bindgen(getter)]
    pub fn mask(&self) -> Option<u8> {
        self.mask
    }
    #[wasm_bindgen(setter)]
    pub fn set_mask(&mut self, v: u8) {
        self.mask = Some(v);
    }
}

#[cfg(feature = "styled")]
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

#[wasm_bindgen]
#[cfg(feature = "styled")]
pub fn generate_qr_styled_svg(content: &str, options: &StyledQROptions) -> Result<String, JsValue> {
    let mut builder = QRBuilder::new(content.to_string());

    if let Some(ref ecl) = options.ecl {
        builder.ecl(parse_ecl(ecl));
    }
    if let Some(version) = options.version {
        if let Some(v) = parse_version(version) {
            builder.version(v);
        }
    }
    if let Some(mask) = options.mask {
        if let Some(m) = parse_mask(mask) {
            builder.mask(m);
        }
    }

    let qrcode = builder
        .build()
        .map_err(|e| JsValue::from_str(&format!("{:?}", e)))?;

    let svg_options = SvgOptions {
        size: options.width.unwrap_or(300),
        margin: options.margin.unwrap_or(4),
        dots_options: DotOptions {
            style: options
                .dots_type
                .as_ref()
                .map(|s| parse_dot_style(s))
                .unwrap_or(DotStyle::Square),
            color: parse_color_from_options(
                options.dots_color.as_ref(),
                options.dots_gradient_type.as_ref(),
                options.dots_gradient_rotation,
                options.dots_gradient_stops.as_ref(),
            )
            .unwrap_or_else(|| SvgColor::from_hex("#000000")),
            round_size: true,
        },
        corners_square_options: if options.corners_square_type.is_some()
            || options.corners_square_color.is_some()
            || options.corners_square_gradient_type.is_some()
        {
            Some(CornerSquareOptions {
                style: options
                    .corners_square_type
                    .as_ref()
                    .map(|s| parse_corner_square_style(s))
                    .unwrap_or(CornerSquareStyle::Square),
                color: parse_color_from_options(
                    options.corners_square_color.as_ref(),
                    options.corners_square_gradient_type.as_ref(),
                    options.corners_square_gradient_rotation,
                    options.corners_square_gradient_stops.as_ref(),
                )
                .unwrap_or_else(|| SvgColor::from_hex("#000000")),
            })
        } else {
            None
        },
        corners_dot_options: if options.corners_dot_type.is_some()
            || options.corners_dot_color.is_some()
            || options.corners_dot_gradient_type.is_some()
        {
            Some(CornerDotOptions {
                style: options
                    .corners_dot_type
                    .as_ref()
                    .map(|s| parse_corner_dot_style(s))
                    .unwrap_or(CornerDotStyle::Square),
                color: parse_color_from_options(
                    options.corners_dot_color.as_ref(),
                    options.corners_dot_gradient_type.as_ref(),
                    options.corners_dot_gradient_rotation,
                    options.corners_dot_gradient_stops.as_ref(),
                )
                .unwrap_or_else(|| SvgColor::from_hex("#000000")),
            })
        } else {
            None
        },
        background_options: if options.background_color.is_some()
            || options.background_gradient_type.is_some()
        {
            Some(BackgroundOptions {
                color: parse_color_from_options(
                    options.background_color.as_ref(),
                    options.background_gradient_type.as_ref(),
                    options.background_gradient_rotation,
                    options.background_gradient_stops.as_ref(),
                )
                .unwrap_or_else(|| SvgColor::from_hex("#FFFFFF")),
                round: options.background_round.unwrap_or(0.0),
            })
        } else {
            None
        },
        image_options: if let Some(source) = &options.image_source {
            Some(ImageOptions {
                image: source.clone(),
                hide_background_dots: true,
                image_size: options.image_size.unwrap_or(0.4),
                margin: options.image_margin.unwrap_or(0),
            })
        } else {
            None
        },
        ..Default::default()
    };

    Ok(to_svg_with_options(&qrcode, svg_options))
}
