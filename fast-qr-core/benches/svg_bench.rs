use criterion::{black_box, criterion_group, criterion_main, Criterion};
use std::time::Duration;

use fast_qr_core::{
    svg::{
        to_svg_with_options, ColorStop, CornerDotOptions, CornerDotStyle, CornerSquareOptions,
        CornerSquareStyle, DotOptions, DotStyle, Gradient, GradientType, SvgColor, SvgOptions,
    },
    QRBuilder, Version, ECL,
};

fn generate_qr() -> fast_qr_core::QRCode {
    QRBuilder::new("https://example.com/benchmark-test-data".to_string())
        .build()
        .unwrap()
}

fn bench_square_dots(c: &mut Criterion) {
    let qr = generate_qr();
    let options = SvgOptions {
        size: 400,
        margin: 20,
        dots_options: DotOptions {
            style: DotStyle::Square,
            color: SvgColor::from_hex("#000000"),
            round_size: true,
        },
        ..Default::default()
    };

    c.bench_function("svg_square_dots", |b| {
        b.iter(|| to_svg_with_options(black_box(&qr), black_box(options.clone())))
    });
}

fn bench_rounded_dots(c: &mut Criterion) {
    let qr = generate_qr();
    let options = SvgOptions {
        size: 400,
        margin: 20,
        dots_options: DotOptions {
            style: DotStyle::Rounded,
            color: SvgColor::from_hex("#000000"),
            round_size: true,
        },
        ..Default::default()
    };

    c.bench_function("svg_rounded_dots", |b| {
        b.iter(|| to_svg_with_options(black_box(&qr), black_box(options.clone())))
    });
}

fn bench_circle_dots(c: &mut Criterion) {
    let qr = generate_qr();
    let options = SvgOptions {
        size: 400,
        margin: 20,
        dots_options: DotOptions {
            style: DotStyle::Dots,
            color: SvgColor::from_hex("#000000"),
            round_size: true,
        },
        ..Default::default()
    };

    c.bench_function("svg_circle_dots", |b| {
        b.iter(|| to_svg_with_options(black_box(&qr), black_box(options.clone())))
    });
}

fn bench_with_gradient(c: &mut Criterion) {
    let qr = generate_qr();
    let gradient = Gradient {
        gradient_type: GradientType::Linear,
        rotation: 0.0,
        color_stops: vec![
            ColorStop {
                offset: 0.0,
                color: "#FF6B6B".to_string(),
            },
            ColorStop {
                offset: 1.0,
                color: "#4ECDC4".to_string(),
            },
        ],
    };
    let options = SvgOptions {
        size: 400,
        margin: 20,
        dots_options: DotOptions {
            style: DotStyle::Dots,
            color: SvgColor::Gradient(gradient),
            round_size: true,
        },
        ..Default::default()
    };

    c.bench_function("svg_with_gradient", |b| {
        b.iter(|| to_svg_with_options(black_box(&qr), black_box(options.clone())))
    });
}

fn bench_with_corners(c: &mut Criterion) {
    let qr = generate_qr();
    let options = SvgOptions {
        size: 400,
        margin: 20,
        dots_options: DotOptions {
            style: DotStyle::Rounded,
            color: SvgColor::from_hex("#2c3e50"),
            round_size: true,
        },
        corners_square_options: Some(CornerSquareOptions {
            style: CornerSquareStyle::Dot,
            color: SvgColor::from_hex("#e74c3c"),
        }),
        corners_dot_options: Some(CornerDotOptions {
            style: CornerDotStyle::Dot,
            color: SvgColor::from_hex("#3498db"),
        }),
        ..Default::default()
    };

    c.bench_function("svg_with_corners", |b| {
        b.iter(|| to_svg_with_options(black_box(&qr), black_box(options.clone())))
    });
}

fn bench_full_styled(c: &mut Criterion) {
    let qr = generate_qr();
    let bg_gradient = Gradient {
        gradient_type: GradientType::Radial,
        rotation: 0.0,
        color_stops: vec![
            ColorStop {
                offset: 0.0,
                color: "#f5f5f5".to_string(),
            },
            ColorStop {
                offset: 1.0,
                color: "#e0e0e0".to_string(),
            },
        ],
    };
    let options = SvgOptions {
        size: 500,
        margin: 30,
        dots_options: DotOptions {
            style: DotStyle::Rounded,
            color: SvgColor::from_hex("#8e44ad"),
            round_size: true,
        },
        corners_square_options: Some(CornerSquareOptions {
            style: CornerSquareStyle::Rounded,
            color: SvgColor::from_hex("#9b59b6"),
        }),
        corners_dot_options: Some(CornerDotOptions {
            style: CornerDotStyle::Dot,
            color: SvgColor::from_hex("#8e44ad"),
        }),
        background_options: Some(fast_qr_core::svg::BackgroundOptions {
            color: SvgColor::Gradient(bg_gradient),
            round: 0.1,
        }),
        ..Default::default()
    };

    c.bench_function("svg_full_styled", |b| {
        b.iter(|| to_svg_with_options(black_box(&qr), black_box(options.clone())))
    });
}

criterion_group!(
    benches,
    bench_square_dots,
    bench_rounded_dots,
    bench_circle_dots,
    bench_with_gradient,
    bench_with_corners,
    bench_full_styled,
    bench_svg_shapes,
    bench_svg_versions,
);

criterion_main!(benches);

fn bench_svg_shapes(c: &mut Criterion) {
    let qr = QRBuilder::new("https://example.com/".to_string())
        .build()
        .unwrap();

    let mut group = c.benchmark_group("svg_shapes");
    group.measurement_time(Duration::from_secs(5));
    group.sample_size(100);

    for style in [
        DotStyle::Square,
        DotStyle::Dots,
        DotStyle::Rounded,
        DotStyle::SquareRounded,
    ] {
        let name = match style {
            DotStyle::Square => "square",
            DotStyle::Dots => "circle",
            DotStyle::Rounded => "rounded",
            DotStyle::SquareRounded => "square-rounded",
        };
        group.bench_function(name, |b| {
            let options = SvgOptions {
                size: 400,
                margin: 20,
                dots_options: DotOptions {
                    style,
                    color: SvgColor::from_hex("#000000"),
                    round_size: true,
                },
                ..Default::default()
            };
            b.iter(|| to_svg_with_options(black_box(&qr), black_box(options.clone())))
        });
    }

    group.finish();
}

fn bench_svg_versions(c: &mut Criterion) {
    for (version, name) in [
        (Version::V03, "V03"),
        (Version::V10, "V10"),
        (Version::V20, "V20"),
        (Version::V30, "V30"),
        (Version::V40, "V40"),
    ] {
        let qr = QRBuilder::new("https://example.com/".to_string())
            .ecl(ECL::H)
            .version(version)
            .build()
            .unwrap();

        let mut group = c.benchmark_group(format!("svg_versions/{}", name));
        group.measurement_time(Duration::from_secs(5));
        group.sample_size(100);

        group.bench_function("square", |b| {
            let options = SvgOptions {
                size: 400,
                margin: 20,
                dots_options: DotOptions {
                    style: DotStyle::Square,
                    color: SvgColor::from_hex("#000000"),
                    round_size: true,
                },
                ..Default::default()
            };
            b.iter(|| to_svg_with_options(black_box(&qr), black_box(options.clone())))
        });

        group.bench_function("rounded", |b| {
            let options = SvgOptions {
                size: 400,
                margin: 20,
                dots_options: DotOptions {
                    style: DotStyle::Rounded,
                    color: SvgColor::from_hex("#000000"),
                    round_size: true,
                },
                ..Default::default()
            };
            b.iter(|| to_svg_with_options(black_box(&qr), black_box(options.clone())))
        });

        group.finish();
    }
}
