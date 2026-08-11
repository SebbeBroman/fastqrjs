use fast_qr::qr::QRCode;
use std::fmt::Write;

mod writers {
    use std::fmt::Write;

    const COORD_CACHE_SIZE: usize = 200;
    const SIMPLE_COORD_WIDTH: usize = 3;

    const fn digit_count(n: usize) -> u8 {
        if n >= 100 {
            3
        } else if n >= 10 {
            2
        } else {
            1
        }
    }

    const fn build_coord_cache() -> (
        [[u8; SIMPLE_COORD_WIDTH]; COORD_CACHE_SIZE],
        [u8; COORD_CACHE_SIZE],
    ) {
        let mut values = [[0; SIMPLE_COORD_WIDTH]; COORD_CACHE_SIZE];
        let mut lens = [0; COORD_CACHE_SIZE];
        let mut i = 0;
        while i < COORD_CACHE_SIZE {
            let len = digit_count(i);
            lens[i] = len;
            if i >= 100 {
                values[i][0] = b'0' + (i / 100) as u8;
                values[i][1] = b'0' + ((i / 10) % 10) as u8;
                values[i][2] = b'0' + (i % 10) as u8;
            } else if i >= 10 {
                values[i][0] = b'0' + (i / 10) as u8;
                values[i][1] = b'0' + (i % 10) as u8;
            } else {
                values[i][0] = b'0' + i as u8;
            }
            i += 1;
        }
        (values, lens)
    }

    const COORD_CACHE: (
        [[u8; SIMPLE_COORD_WIDTH]; COORD_CACHE_SIZE],
        [u8; COORD_CACHE_SIZE],
    ) = build_coord_cache();

    #[inline]
    fn push_cached<const WIDTH: usize>(
        out: &mut String,
        cache: &([[u8; WIDTH]; COORD_CACHE_SIZE], [u8; COORD_CACHE_SIZE]),
        n: usize,
    ) -> bool {
        if n >= COORD_CACHE_SIZE {
            return false;
        }
        let len = cache.1[n] as usize;
        let bytes = &cache.0[n][..len];
        out.push_str(unsafe { core::str::from_utf8_unchecked(bytes) });
        true
    }

    #[inline]
    pub fn push_int(out: &mut String, n: usize) {
        if !push_cached(out, &COORD_CACHE, n) {
            let _ = write!(out, "{}", n);
        }
    }

    #[inline]
    pub fn write_run(out: &mut String, y: usize, x: usize, len: usize) {
        out.push('M');
        push_int(out, x);
        out.push(',');
        push_int(out, y);
        out.push('h');
        push_int(out, len);
        out.push_str("v1h-");
        push_int(out, len);
        out.push('Z');
    }

    #[inline]
    pub fn write_circle(out: &mut String, y: usize, x: usize) {
        out.push('M');
        push_int(out, x + 1);
        out.push(',');
        push_int(out, y);
        out.push_str(".5a.5,.5 0 1,1 0,-.1");
    }

    #[inline]
    pub fn write_rounded(out: &mut String, y: usize, x: usize) {
        // Rounded square: 0.6×0.6 cell (0.2→0.8) with corner radius ~0.15 using quadratic beziers
        // M x.35,y.2 → right edge → top-right curve → down → bottom-right → left edge → bottom-left → up → top-left → close
        let _ = write!(
            out,
            "M{}.35,{}.2h.3q.15,0,.15,.15v.3q0,.15,-.15,.15h-.3q-.15,0,-.15,-.15v-.3q0,-.15,.15,-.15z",
            x, y
        );
    }

    /// Rounded: a full 1×1 module with rounded corners only where there is no adjacent dark neighbor.
    /// R = 0.4.  `has_*` flags should be false for out-of-bounds and finder-pattern cells.
    pub fn write_connected(
        out: &mut String,
        y: usize,
        x: usize,
        has_up: bool,
        has_down: bool,
        has_left: bool,
        has_right: bool,
    ) {
        const R: f64 = 0.4;
        let fx = x as f64;
        let fy = y as f64;

        let tl = !(has_up || has_left);
        let tr = !(has_up || has_right);
        let br = !(has_down || has_right);
        let bl = !(has_down || has_left);

        // Start just past the top-left corner along the top edge
        let _ = write!(out, "M{},{}", fx + if tl { R } else { 0.0 }, fy);
        // Top edge → top-right corner
        let _ = write!(out, "H{}", fx + 1.0 - if tr { R } else { 0.0 });
        if tr {
            let _ = write!(out, "q{},0 {},{}", R, R, R);
        }
        // Right edge → bottom-right corner
        let _ = write!(out, "V{}", fy + 1.0 - if br { R } else { 0.0 });
        if br {
            let _ = write!(out, "q0,{} {},{}", R, -R, R);
        }
        // Bottom edge → bottom-left corner
        let _ = write!(out, "H{}", fx + if bl { R } else { 0.0 });
        if bl {
            let _ = write!(out, "q{},0 {},{}", -R, -R, -R);
        }
        // Left edge → top-left corner
        let _ = write!(out, "V{}", fy + if tl { R } else { 0.0 });
        if tl {
            let _ = write!(out, "q0,{} {},{}", -R, R, -R);
        }
        out.push('Z');
    }
}

#[derive(Debug, Clone)]
pub struct SvgOptions {
    pub size: u32,
    pub margin: u32,
    pub shape: Shape,
    pub dots_options: DotOptions,
    pub corners_square_options: Option<CornerSquareOptions>,
    pub corners_dot_options: Option<CornerDotOptions>,
    pub background_options: Option<BackgroundOptions>,
    pub image_options: Option<ImageOptions>,
}

impl Default for SvgOptions {
    fn default() -> Self {
        Self {
            size: 300,
            margin: 0,
            shape: Shape::Square,
            dots_options: DotOptions::default(),
            corners_square_options: None,
            corners_dot_options: None,
            background_options: None,
            image_options: None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Shape {
    Square,
    Circle,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum DotStyle {
    Dots,
    SquareRounded,
    Square,
    Rounded,
}

impl Default for DotStyle {
    fn default() -> Self {
        DotStyle::Square
    }
}

#[derive(Debug, Clone)]
pub enum SvgColor {
    Solid(String),
    Gradient(Gradient),
}

impl SvgColor {
    pub fn from_hex(hex: &str) -> Self {
        SvgColor::Solid(hex.to_string())
    }
}

#[derive(Debug, Clone)]
pub struct Gradient {
    pub gradient_type: GradientType,
    pub rotation: f64,
    pub color_stops: Vec<ColorStop>,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum GradientType {
    Linear,
    Radial,
}

#[derive(Debug, Clone)]
pub struct ColorStop {
    pub offset: f64,
    pub color: String,
}

#[derive(Debug, Clone)]
pub struct DotOptions {
    pub style: DotStyle,
    pub color: SvgColor,
    pub round_size: bool,
}

impl Default for DotOptions {
    fn default() -> Self {
        Self {
            style: DotStyle::Square,
            color: SvgColor::from_hex("#000000"),
            round_size: true,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum CornerSquareStyle {
    Dot,
    Square,
    Rounded,
}

#[derive(Debug, Clone)]
pub struct CornerSquareOptions {
    pub style: CornerSquareStyle,
    pub color: SvgColor,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum CornerDotStyle {
    Dot,
    Square,
}

#[derive(Debug, Clone)]
pub struct CornerDotOptions {
    pub style: CornerDotStyle,
    pub color: SvgColor,
}

#[derive(Debug, Clone)]
pub struct BackgroundOptions {
    pub color: SvgColor,
    pub round: f64,
}

#[derive(Debug, Clone)]
pub struct ImageOptions {
    pub image: String,
    pub hide_background_dots: bool,
    pub image_size: f64,
    pub margin: u32,
}

pub struct SvgGenerator {
    options: SvgOptions,
    instance_id: usize,
}

impl SvgGenerator {
    pub fn new(options: SvgOptions) -> Self {
        use std::sync::atomic::{AtomicUsize, Ordering};
        static INSTANCE_COUNT: AtomicUsize = AtomicUsize::new(0);
        Self {
            options,
            instance_id: INSTANCE_COUNT.fetch_add(1, Ordering::SeqCst),
        }
    }

    pub fn generate(&mut self, qr: &QRCode) -> String {
        let count = qr.size as usize;
        let margin = self.options.margin as usize;
        let total_size = count + margin * 2;

        let exclusion = self.image_exclusion_zone(count, margin);
        let has_gradients = self.has_gradients();
        let mut svg = String::with_capacity(count * count * 20 + 500);

        let width = self.options.size;
        let height = self.options.size;

        write!(
            svg,
            r#"<svg width="{}" height="{}" viewBox="0 0 {} {}" xmlns="http://www.w3.org/2000/svg""#,
            width, height, total_size, total_size
        )
        .unwrap();
        if has_gradients {
            svg.push_str(r#" xmlns:xlink="http://www.w3.org/1999/xlink""#);
        }
        svg.push_str(">\n");

        if has_gradients {
            svg.push_str("<defs>");
            self.generate_gradients(&mut svg, count, margin);
            svg.push_str("</defs>");
        }

        self.draw_background(&mut svg, total_size);

        let (fill_value, _) = match &self.options.dots_options.color {
            SvgColor::Solid(c) => (c.clone(), true),
            SvgColor::Gradient(_) => (format!("url('#dot-color-{}')", self.instance_id), true),
        };

        write!(svg, r#"<g fill="{}">"#, fill_value).unwrap();

        match self.options.dots_options.style {
            DotStyle::Square => self.draw_square_dots(&mut svg, qr, count, margin, exclusion),
            DotStyle::Dots => self.draw_circle_dots(&mut svg, qr, count, margin, exclusion),
            DotStyle::SquareRounded => {
                self.draw_rounded_dots(&mut svg, qr, count, margin, exclusion)
            }
            DotStyle::Rounded => self.draw_connected_dots(&mut svg, qr, count, margin, exclusion),
        }

        svg.push_str("</g>");
        self.draw_corners(&mut svg, qr, count, margin);

        if let Some(img_opts) = &self.options.image_options {
            self.draw_image(&mut svg, count, margin, img_opts);
        }

        svg.push_str("</svg>");
        svg
    }

    fn has_gradients(&self) -> bool {
        fn is_gradient(color: &SvgColor) -> bool {
            matches!(color, SvgColor::Gradient(_))
        }
        is_gradient(&self.options.dots_options.color)
            || self
                .options
                .corners_square_options
                .as_ref()
                .map(|o| is_gradient(&o.color))
                .unwrap_or(false)
            || self
                .options
                .corners_dot_options
                .as_ref()
                .map(|o| is_gradient(&o.color))
                .unwrap_or(false)
            || self
                .options
                .background_options
                .as_ref()
                .map(|o| is_gradient(&o.color))
                .unwrap_or(false)
    }

    fn generate_gradients(&self, svg: &mut String, count: usize, margin: usize) {
        if let SvgColor::Gradient(gradient) = &self.options.dots_options.color {
            let total = count + margin * 2;
            self.write_gradient(
                svg,
                &format!("dot-color-{}", self.instance_id),
                gradient,
                0.0,
                0.0,
                total as f64,
                total as f64,
                0.0,
            );
        }

        if let Some(opts) = &self.options.corners_square_options {
            if let SvgColor::Gradient(gradient) = &opts.color {
                for (col, row, rotation) in [
                    (margin, margin, 0.0),
                    (margin + count - 7, margin, std::f64::consts::PI / 2.0),
                    (margin, margin + count - 7, -std::f64::consts::PI / 2.0),
                ] {
                    self.write_gradient(
                        svg,
                        &format!("corners-square-color-{}-{}-{}", col, row, self.instance_id),
                        gradient,
                        col as f64,
                        row as f64,
                        7.0,
                        7.0,
                        rotation,
                    );
                }
            }
        }

        if let Some(opts) = &self.options.corners_dot_options {
            if let SvgColor::Gradient(gradient) = &opts.color {
                for (col, row, rotation) in [
                    (margin, margin, 0.0),
                    (margin + count - 7, margin, std::f64::consts::PI / 2.0),
                    (margin, margin + count - 7, -std::f64::consts::PI / 2.0),
                ] {
                    // Note: corner dots are drawn at (col+2, row+2), so gradient ID must match
                    let dot_x = col + 2;
                    let dot_y = row + 2;
                    self.write_gradient(
                        svg,
                        &format!("corners-dot-color-{}-{}-{}", dot_x, dot_y, self.instance_id),
                        gradient,
                        dot_x as f64,
                        dot_y as f64,
                        3.0,
                        3.0,
                        rotation,
                    );
                }
            }
        }

        if let Some(bg_opts) = &self.options.background_options {
            if let SvgColor::Gradient(gradient) = &bg_opts.color {
                let total = count + margin * 2;
                self.write_gradient(
                    svg,
                    &format!("background-color-{}", self.instance_id),
                    gradient,
                    0.0,
                    0.0,
                    total as f64,
                    total as f64,
                    0.0,
                );
            }
        }
    }

    fn write_gradient(
        &self,
        svg: &mut String,
        name: &str,
        gradient: &Gradient,
        x: f64,
        y: f64,
        width: f64,
        height: f64,
        additional_rotation: f64,
    ) {
        match gradient.gradient_type {
            GradientType::Radial => {
                let cx = x + width / 2.0;
                let cy = y + height / 2.0;
                let r = width.max(height) / 2.0;
                write!(svg, r#"    <radialGradient id="{}" gradientUnits="userSpaceOnUse" cx="{}" cy="{}" r="{}" fx="{}" fy="{}">"#, name, cx, cy, r, cx, cy).unwrap();
                for stop in &gradient.color_stops {
                    write!(
                        svg,
                        r#"      <stop offset="{}%" stop-color="{}"/>"#,
                        stop.offset * 100.0,
                        stop.color
                    )
                    .unwrap();
                }
                svg.push_str("    </radialGradient>\n");
            }
            GradientType::Linear => {
                let rotation = ((gradient.rotation + additional_rotation)
                    % (2.0 * std::f64::consts::PI)
                    + 2.0 * std::f64::consts::PI)
                    % (2.0 * std::f64::consts::PI);
                let (x1, y1, x2, y2) =
                    self.calculate_gradient_points(x, y, width, height, rotation);
                write!(svg, r#"    <linearGradient id="{}" gradientUnits="userSpaceOnUse" x1="{}" y1="{}" x2="{}" y2="{}">"#, name, x1, y1, x2, y2).unwrap();
                for stop in &gradient.color_stops {
                    write!(
                        svg,
                        r#"      <stop offset="{}%" stop-color="{}"/>"#,
                        stop.offset * 100.0,
                        stop.color
                    )
                    .unwrap();
                }
                svg.push_str("    </linearGradient>\n");
            }
        }
    }

    fn calculate_gradient_points(
        &self,
        x: f64,
        y: f64,
        width: f64,
        height: f64,
        rotation: f64,
    ) -> (f64, f64, f64, f64) {
        let cx = x + width / 2.0;
        let cy = y + height / 2.0;
        if rotation >= 0.0 && rotation <= 0.25 * std::f64::consts::PI
            || rotation > 1.75 * std::f64::consts::PI && rotation <= 2.0 * std::f64::consts::PI
        {
            (
                cx - width / 2.0,
                cy - (height / 2.0) * rotation.tan(),
                cx + width / 2.0,
                cy + (height / 2.0) * rotation.tan(),
            )
        } else if rotation > 0.25 * std::f64::consts::PI && rotation <= 0.75 * std::f64::consts::PI
        {
            (
                cx - (width / 2.0) / rotation.tan(),
                cy - height / 2.0,
                cx + (width / 2.0) / rotation.tan(),
                cy + height / 2.0,
            )
        } else if rotation > 0.75 * std::f64::consts::PI && rotation <= 1.25 * std::f64::consts::PI
        {
            (
                cx + width / 2.0,
                cy + (height / 2.0) * rotation.tan(),
                cx - width / 2.0,
                cy - (height / 2.0) * rotation.tan(),
            )
        } else {
            (
                cx + (width / 2.0) / rotation.tan(),
                cy + height / 2.0,
                cx - (width / 2.0) / rotation.tan(),
                cy - height / 2.0,
            )
        }
    }

    fn draw_background(&self, svg: &mut String, total_size: usize) {
        if let Some(bg_opts) = &self.options.background_options {
            let color_attr = match &bg_opts.color {
                SvgColor::Solid(c) => format!(r#"fill="{}""#, c),
                SvgColor::Gradient(_) => {
                    format!(r#"fill="url('#background-color-{}')""#, self.instance_id)
                }
            };
            let rx = if bg_opts.round > 0.0 {
                format!(
                    r#"rx="{}" "#,
                    (total_size as f64 * bg_opts.round / 2.0).round()
                )
            } else {
                String::new()
            };
            write!(
                svg,
                r#"  <rect x="0" y="0" width="{}" height="{}" {}{}/>"#,
                total_size, total_size, rx, color_attr
            )
            .unwrap();
        }
    }

    /// Exclusion zone (total-space) for hiding dots behind the embedded image.
    /// Returns (x_min, y_min, x_max_excl, y_max_excl) or None.
    fn image_exclusion_zone(
        &self,
        count: usize,
        margin: usize,
    ) -> Option<(usize, usize, usize, usize)> {
        let img_opts = self.options.image_options.as_ref()?;
        if !img_opts.hide_background_dots {
            return None;
        }
        let image_size = (count as f64 * img_opts.image_size) as usize;
        let img_margin = img_opts.margin as usize;
        let base_x = margin + (count - image_size) / 2;
        let base_y = margin + (count - image_size) / 2;
        Some((
            base_x.saturating_sub(img_margin),
            base_y.saturating_sub(img_margin),
            (base_x + image_size + img_margin).min(margin + count),
            (base_y + image_size + img_margin).min(margin + count),
        ))
    }

    #[inline]
    fn in_exclusion(
        &self,
        ty: usize,
        tx: usize,
        zone: Option<(usize, usize, usize, usize)>,
    ) -> bool {
        match zone {
            Some((x0, y0, x1, y1)) => tx >= x0 && tx < x1 && ty >= y0 && ty < y1,
            None => false,
        }
    }

    /// True if (row, col) in QR-space is a dark data module (not a finder-pattern cell).
    #[inline]
    fn is_dark_data(
        &self,
        qr: &QRCode,
        row: usize,
        col: usize,
        count: usize,
        margin: usize,
    ) -> bool {
        if row >= count || col >= count {
            return false;
        }
        if self.is_finder_pattern(margin + row, margin + col, count, margin) {
            return false;
        }
        qr[row][col].value()
    }

    fn is_finder_pattern(&self, row: usize, col: usize, count: usize, margin: usize) -> bool {
        let qr_row = row - margin;
        let qr_col = col - margin;
        if qr_row < 7 && qr_col < 7 {
            return true;
        }
        if qr_row < 7 && qr_col >= count - 7 {
            return true;
        }
        if qr_row >= count - 7 && qr_col < 7 {
            return true;
        }
        false
    }

    fn draw_square_dots(
        &self,
        svg: &mut String,
        qr: &QRCode,
        count: usize,
        margin: usize,
        exclusion: Option<(usize, usize, usize, usize)>,
    ) {
        svg.push_str(r#"<path d=""#);
        for row in 0..count {
            let qr_row = &qr[row];
            let y = margin + row;
            let mut col = 0;
            while col < count {
                let x = margin + col;
                if self.is_finder_pattern(y, x, count, margin)
                    || !qr_row[col].value()
                    || self.in_exclusion(y, x, exclusion)
                {
                    col += 1;
                    continue;
                }
                let start_col = col;
                while col < count
                    && !self.is_finder_pattern(y, margin + col, count, margin)
                    && qr_row[col].value()
                    && !self.in_exclusion(y, margin + col, exclusion)
                {
                    col += 1;
                }
                writers::write_run(svg, y, margin + start_col, col - start_col);
            }
        }
        svg.push_str(r#""/>"#);
    }

    fn draw_circle_dots(
        &self,
        svg: &mut String,
        qr: &QRCode,
        count: usize,
        margin: usize,
        exclusion: Option<(usize, usize, usize, usize)>,
    ) {
        svg.push_str(r#"<path d=""#);
        for row in 0..count {
            let qr_row = &qr[row];
            let y = margin + row;
            for col in 0..count {
                let x = margin + col;
                if self.is_finder_pattern(y, x, count, margin)
                    || !qr_row[col].value()
                    || self.in_exclusion(y, x, exclusion)
                {
                    continue;
                }
                writers::write_circle(svg, y, x);
            }
        }
        svg.push_str(r#""/>"#);
    }

    fn draw_rounded_dots(
        &self,
        svg: &mut String,
        qr: &QRCode,
        count: usize,
        margin: usize,
        exclusion: Option<(usize, usize, usize, usize)>,
    ) {
        svg.push_str(r#"<path d=""#);
        for row in 0..count {
            let qr_row = &qr[row];
            let y = margin + row;
            for col in 0..count {
                let x = margin + col;
                if self.is_finder_pattern(y, x, count, margin)
                    || !qr_row[col].value()
                    || self.in_exclusion(y, x, exclusion)
                {
                    continue;
                }
                writers::write_rounded(svg, y, x);
            }
        }
        svg.push_str(r#""/>"#);
    }

    fn draw_connected_dots(
        &self,
        svg: &mut String,
        qr: &QRCode,
        count: usize,
        margin: usize,
        exclusion: Option<(usize, usize, usize, usize)>,
    ) {
        svg.push_str(r#"<path d=""#);
        for row in 0..count {
            let y = margin + row;
            for col in 0..count {
                let x = margin + col;
                if self.is_finder_pattern(y, x, count, margin)
                    || !qr[row][col].value()
                    || self.in_exclusion(y, x, exclusion)
                {
                    continue;
                }
                let has_up = row > 0 && self.is_dark_data(qr, row - 1, col, count, margin);
                let has_down =
                    row + 1 < count && self.is_dark_data(qr, row + 1, col, count, margin);
                let has_left = col > 0 && self.is_dark_data(qr, row, col - 1, count, margin);
                let has_right =
                    col + 1 < count && self.is_dark_data(qr, row, col + 1, count, margin);
                writers::write_connected(svg, y, x, has_up, has_down, has_left, has_right);
            }
        }
        svg.push_str(r#""/>"#);
    }

    fn draw_corners(&self, svg: &mut String, _qr: &QRCode, count: usize, margin: usize) {
        for (col, row) in [
            (margin, margin),
            (margin + count - 7, margin),
            (margin, margin + count - 7),
        ] {
            self.draw_corner_square(svg, col, row);
            self.draw_corner_dot(svg, col + 2, row + 2);
        }
    }

    fn draw_corner_square(&self, svg: &mut String, x: usize, y: usize) {
        let color_attr = if let Some(opts) = &self.options.corners_square_options {
            match &opts.color {
                SvgColor::Solid(c) => c.clone(),
                SvgColor::Gradient(_) => format!(
                    "url('#corners-square-color-{}-{}-{}')",
                    x, y, self.instance_id
                ),
            }
        } else {
            // Fallback to dots color, but use solid black if dots has a gradient
            // since the dot gradient ID wouldn't be valid for corner squares
            match &self.options.dots_options.color {
                SvgColor::Solid(c) => c.clone(),
                SvgColor::Gradient(_) => "#000000".to_string(),
            }
        };

        let style = self
            .options
            .corners_square_options
            .as_ref()
            .map(|o| o.style)
            .unwrap_or(CornerSquareStyle::Square);

        match style {
            CornerSquareStyle::Dot => {
                let cx = x as f64 + 3.5;
                let cy = y as f64 + 3.5;
                write!(
                    svg,
                    r#"<circle cx="{}" cy="{}" r="3.5" fill="{}"/>"#,
                    cx, cy, color_attr
                )
                .unwrap();
                write!(
                    svg,
                    r#"<circle cx="{}" cy="{}" r="2.5" fill="white"/>"#,
                    cx, cy
                )
                .unwrap();
            }
            CornerSquareStyle::Square => {
                // Keep the finder border in one shape. Adjacent module-sized rects can
                // expose antialiasing seams when an SVG is rasterized at a fractional scale.
                write!(
                    svg,
                    r#"<path d="M{x},{y}h7v7h-7zM{},{}v5h5v-5z" fill="{}" fill-rule="evenodd"/>"#,
                    x + 1,
                    y + 1,
                    color_attr
                )
                .unwrap();
            }
            CornerSquareStyle::Rounded => {
                // Draw outer rounded rect with stroke, leaving center transparent
                // stroke-width=1 creates a 0.5px border on each side (total 1px)
                // 6x6 rect with 0.5 stroke on each side = 7x7 total
                // Position at (x+0.5, y+0.5) so stroke extends to (x, y) and (x+7, y+7)
                write!(
                    svg,
                    r#"<rect x="{}" y="{}" width="6" height="6" rx="0.5" fill="none" stroke="{}" stroke-width="1"/>"#,
                    x as f64 + 0.5, y as f64 + 0.5, color_attr
                )
                .unwrap();
            }
        }
    }

    fn draw_corner_dot(&self, svg: &mut String, x: usize, y: usize) {
        let color_attr = if let Some(opts) = &self.options.corners_dot_options {
            match &opts.color {
                SvgColor::Solid(c) => c.clone(),
                SvgColor::Gradient(_) => {
                    format!("url('#corners-dot-color-{}-{}-{}')", x, y, self.instance_id)
                }
            }
        } else {
            // Fallback to dots color, but use solid black if dots has a gradient
            // since the dot gradient ID wouldn't be valid for corner dots
            match &self.options.dots_options.color {
                SvgColor::Solid(c) => c.clone(),
                SvgColor::Gradient(_) => "#000000".to_string(),
            }
        };

        let style = self
            .options
            .corners_dot_options
            .as_ref()
            .map(|o| o.style)
            .unwrap_or(CornerDotStyle::Square);

        match style {
            CornerDotStyle::Dot => {
                write!(
                    svg,
                    r#"<circle cx="{}.5" cy="{}.5" r="1.5" fill="{}"/>"#,
                    x + 1,
                    y + 1,
                    color_attr
                )
                .unwrap();
            }
            CornerDotStyle::Square => {
                // A single rect prevents a visible 3×3 grid of antialiasing seams.
                write!(
                    svg,
                    r#"<rect x="{}" y="{}" width="3" height="3" fill="{}"/>"#,
                    x, y, color_attr
                )
                .unwrap();
            }
        }
    }

    fn draw_image(&self, svg: &mut String, count: usize, margin: usize, img_opts: &ImageOptions) {
        let image_size = (count as f64 * img_opts.image_size) as usize;
        let x = margin + (count - image_size) / 2;
        let y = margin + (count - image_size) / 2;
        write!(
            svg,
            r#"<image href="{}" x="{}" y="{}" width="{}" height="{}"/>"#,
            img_opts.image, x, y, image_size, image_size
        )
        .unwrap();
    }
}

pub fn to_svg_with_options(qr: &QRCode, options: SvgOptions) -> String {
    SvgGenerator::new(options).generate(qr)
}

pub fn to_svg(qr: &QRCode, size: u32) -> String {
    to_svg_with_options(
        qr,
        SvgOptions {
            size,
            ..Default::default()
        },
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::QRBuilder;

    fn create_test_qr() -> QRCode {
        QRBuilder::new("test".to_string()).build().unwrap()
    }

    #[test]
    fn test_basic_svg_generation() {
        let qr = create_test_qr();
        let svg = to_svg(&qr, 300);
        assert!(svg.starts_with("<svg"));
        assert!(svg.ends_with("</svg>"));
    }

    #[test]
    fn test_svg_with_rounded_dots() {
        let qr = create_test_qr();
        let options = SvgOptions {
            size: 400,
            dots_options: DotOptions {
                style: DotStyle::Rounded,
                ..Default::default()
            },
            ..Default::default()
        };
        let svg = to_svg_with_options(&qr, options);
        assert!(svg.contains("<svg"));
    }

    #[test]
    fn test_svg_with_dots_style() {
        let qr = create_test_qr();
        let options = SvgOptions {
            size: 400,
            dots_options: DotOptions {
                style: DotStyle::Dots,
                ..Default::default()
            },
            ..Default::default()
        };
        let svg = to_svg_with_options(&qr, options);
        // Circle style uses path with arc command
        assert!(svg.contains("a.5,.5"));
    }

    #[test]
    fn test_finder_pattern_detection() {
        let generator = SvgGenerator::new(SvgOptions::default());
        // With margin 4: margin=4, count=21
        // Finder patterns are at (margin, margin), (margin+count-7, margin), (margin, margin+count-7)
        // That's (4, 4), (18, 4), (4, 18) in total coordinates
        assert!(generator.is_finder_pattern(4, 4, 21, 4)); // top-left
        assert!(generator.is_finder_pattern(18, 4, 21, 4)); // top-right
        assert!(generator.is_finder_pattern(4, 18, 21, 4)); // bottom-left
        assert!(!generator.is_finder_pattern(14, 10, 21, 4)); // data area
    }

    #[test]
    fn test_square_finder_parts_are_single_shapes() {
        let qr = create_test_qr();
        let svg = to_svg_with_options(
            &qr,
            SvgOptions {
                corners_square_options: Some(CornerSquareOptions {
                    style: CornerSquareStyle::Square,
                    color: SvgColor::from_hex("#000000"),
                }),
                corners_dot_options: Some(CornerDotOptions {
                    style: CornerDotStyle::Square,
                    color: SvgColor::from_hex("#000000"),
                }),
                ..Default::default()
            },
        );

        assert_eq!(svg.matches("fill-rule=\"evenodd\"").count(), 3);
        assert_eq!(svg.matches("width=\"3\" height=\"3\"").count(), 3);
        assert!(!svg.contains("width=\"1\" height=\"1\""));
    }
}
