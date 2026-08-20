/**
 * Generate favicon, apple-touch icon, OG image, and web manifest.
 * QR marks encode https://fastqrjs.com with the playground brand styling.
 */
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateSvg, generateDataUri } from "fastqrjs";
import QRCode from "qrcode";
import { Resvg } from "@resvg/resvg-js";
import { PAGE_META, SITE_NAME, DEFAULT_DESCRIPTION } from "./social-meta.js";
import { useCommittedArtifacts } from "./ci-env.js";

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(siteRoot, "public");
const fontDir = path.join(siteRoot, ".cache", "fonts");
const requiredPublic = [
  "favicon.svg",
  "apple-touch-icon.png",
  "icon-512.png",
  "site.webmanifest",
  ...Object.values(PAGE_META).map((page) => page.image.replace(/^\//, "")),
];

if (useCommittedArtifacts()) {
  const missing = requiredPublic.filter(
    (file) => !existsSync(path.join(publicDir, file)),
  );
  if (missing.length === 0) {
    console.log("CI: using committed brand assets");
    process.exit(0);
  }
  console.warn(`CI: generating brand assets (missing ${missing.join(", ")})`);
}

const CANVAS = "#0c0e12";
const PANEL = "#10141b";
const INK = "#e8ecf1";
const MUTED = "#8b95a5";
const LINE = "#243041";
const ACCENT = "#d4ff4a";
const ACCENT_INK = "#10140a";
const SITE_URL = "https://fastqrjs.com";

const logo = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${ACCENT}"/><text x="32" y="42" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="26" font-weight="700" fill="${ACCENT_INK}">FQ</text></svg>`.replace(
    /\s+/g,
    " ",
  ),
)}`;

const FONTS = [
  {
    file: "IBMPlexSans-SemiBold.ttf",
    url: "https://cdn.jsdelivr.net/fontsource/fonts/ibm-plex-sans@5.2.5/latin-600-normal.ttf",
  },
  {
    file: "IBMPlexMono-Medium.ttf",
    url: "https://cdn.jsdelivr.net/fontsource/fonts/ibm-plex-mono@5.2.5/latin-500-normal.ttf",
  },
  {
    file: "IBMPlexMono-SemiBold.ttf",
    url: "https://cdn.jsdelivr.net/fontsource/fonts/ibm-plex-mono@5.2.5/latin-600-normal.ttf",
  },
];

async function ensureFonts() {
  mkdirSync(fontDir, { recursive: true });
  const fontFiles = [];
  for (const font of FONTS) {
    const dest = path.join(fontDir, font.file);
    if (!existsSync(dest)) {
      const response = await fetch(font.url, {
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) {
        throw new Error(`Failed to download ${font.file}: ${response.status}`);
      }
      writeFileSync(dest, Buffer.from(await response.arrayBuffer()));
    }
    fontFiles.push(dest);
  }
  return fontFiles;
}

function rasterize(svg, fontFiles, width) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    dpi: 192,
    background: CANVAS,
    font: {
      fontFiles,
      loadSystemFonts: false,
      defaultFontFamily: "IBM Plex Sans",
    },
  });
  return resvg.render().asPng();
}

function nestedSvg(svg, x, y, size) {
  return svg
    .replace(/<\?xml[^>]*>/, "")
    .replace(/<!DOCTYPE[^>]*>/, "")
    .trim()
    .replace(/<svg([^>]*)>/, (_match, attrs) => {
      const cleaned = String(attrs)
        .replace(/\s(width|height|x|y)="[^"]*"/g, "")
        .replace(/\sxmlns:xlink="[^"]*"/g, "");
      return `<svg${cleaned} x="${x}" y="${y}" width="${size}" height="${size}">`;
    });
}

function fqBadge(cx, cy, size) {
  const r = Math.round(size * 0.22);
  return `
    <rect x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}" rx="${r}" fill="${ACCENT}"/>
    <text x="${cx}" y="${cy + size * 0.16}" text-anchor="middle" font-family="IBM Plex Mono" font-size="${size * 0.42}" font-weight="600" fill="${ACCENT_INK}">FQ</text>
  `;
}

async function qrSvg(content, size) {
  return generateSvg(content, {
    width: size,
    margin: 1,
    ecl: "H",
    dots: { type: "rounded", color: INK },
    cornersSquare: { type: "rounded", color: INK },
    cornersDot: { type: "dot", color: ACCENT },
    background: { color: CANVAS, round: 0.18 },
  });
}

function chipRow(labels) {
  let x = 72;
  const parts = [];
  for (const label of labels) {
    const width = Math.max(88, label.length * 11 + 36);
    parts.push(
      `<rect x="${x}" y="430" width="${width}" height="40" rx="8" fill="${PANEL}" stroke="${LINE}"/>`,
      `<text x="${x + width / 2}" y="456" text-anchor="middle">${label}</text>`,
    );
    x += width + 12;
  }
  return `<g font-family="IBM Plex Mono" font-size="18" font-weight="500" fill="${INK}">${parts.join("")}</g>`;
}

function ogSvg(qr, layout) {
  const qrX = 708;
  const qrY = 93;
  const qrSize = 444;
  const badge = qrSize * 0.28;
  const headlineSize = layout.headline.length > 8 ? 72 : 86;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  ${ogDefs()}
  <rect width="1200" height="630" fill="${CANVAS}"/>
  <rect width="1200" height="630" fill="url(#glowA)"/>
  <rect width="1200" height="630" fill="url(#glowB)"/>
  <rect width="1200" height="630" fill="url(#dots)"/>
  <rect x="0" y="0" width="8" height="630" fill="${ACCENT}"/>

  <text x="72" y="168" font-family="IBM Plex Mono" font-size="22" font-weight="500" letter-spacing="0.18em" fill="${ACCENT}">${layout.kicker}</text>
  <text x="68" y="268" font-family="IBM Plex Mono" font-size="${headlineSize}" font-weight="600" fill="${INK}">${layout.headline}</text>
  ${layout.lines.map((line, index) => `<text x="72" y="${338 + index * 44}" font-family="IBM Plex Sans" font-size="30" font-weight="600" fill="${MUTED}">${line}</text>`).join("")}

  ${chipRow(layout.chips)}

  <text x="72" y="560" font-family="IBM Plex Mono" font-size="22" font-weight="500" fill="${ACCENT}">${layout.urlLabel}</text>

  <rect x="688" y="73" width="484" height="484" rx="40" fill="${PANEL}" stroke="${LINE}" stroke-width="2"/>
  ${nestedSvg(qr, qrX, qrY, qrSize)}
  ${fqBadge(qrX + qrSize / 2, qrY + qrSize / 2, badge)}
</svg>`;
}

function ogDefs() {
  return `<defs>
    <radialGradient id="glowA" cx="12%" cy="0%" r="70%">
      <stop offset="0%" stop-color="#1a2433"/>
      <stop offset="100%" stop-color="${CANVAS}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="100%" cy="10%" r="55%">
      <stop offset="0%" stop-color="#182018"/>
      <stop offset="100%" stop-color="${CANVAS}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="1.4" cy="1.4" r="1.15" fill="${INK}" fill-opacity="0.055"/>
    </pattern>
  </defs>`;
}

function formatOps(ops) {
  if (ops >= 10000) return `${(ops / 1000).toFixed(0)}k/s`;
  if (ops >= 1000) return `${(ops / 1000).toFixed(1)}k/s`;
  return `${Math.round(ops)}/s`;
}

function formatRel(ops, baselineOps) {
  if (!baselineOps || !ops) return "";
  const ratio = ops / baselineOps;
  if (ratio < 1.05) return "";
  if (ratio >= 10) return `${ratio.toFixed(0)}×`;
  if (ratio >= 2) return `${ratio.toFixed(1)}×`;
  return `${ratio.toFixed(2)}×`;
}

async function timeMs(fn, warmup, iterations) {
  for (let i = 0; i < warmup; i++) await fn();
  const start = performance.now();
  for (let i = 0; i < iterations; i++) await fn();
  return (performance.now() - start) / iterations;
}

function mimeFor(filePath) {
  if (filePath.endsWith(".wasm")) return "application/wasm";
  if (filePath.endsWith(".js") || filePath.endsWith(".mjs")) {
    return "text/javascript; charset=utf-8";
  }
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  return "application/octet-stream";
}

function startOgBenchServer() {
  const nm = path.join(siteRoot, "node_modules");
  const allow = {
    "/nm/fastqrjs": path.join(nm, "fastqrjs"),
    "/nm/qr-code-styling": path.join(nm, "qr-code-styling"),
  };
  const html = readFileSync(
    path.join(siteRoot, "scripts", "og-styled-bench.html"),
    "utf8",
  );

  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      if (url.pathname === "/" || url.pathname === "/bench.html") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(html);
        return;
      }
      const prefix = Object.keys(allow).find((key) =>
        url.pathname.startsWith(`${key}/`),
      );
      if (!prefix) {
        res.writeHead(404);
        res.end();
        return;
      }
      const rel = url.pathname.slice(prefix.length + 1);
      const filePath = path.resolve(allow[prefix], rel);
      if (!filePath.startsWith(allow[prefix]) || !existsSync(filePath)) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { "content-type": mimeFor(filePath) });
      res.end(readFileSync(filePath));
    });
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function launchChromium() {
  const { chromium } = await import("playwright-core");
  const attempts = [
    { channel: "chrome" },
    { channel: "chromium" },
    { channel: "msedge" },
    {
      executablePath:
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    },
    { executablePath: "/usr/bin/google-chrome" },
    { executablePath: "/usr/bin/chromium-browser" },
    { executablePath: "/usr/bin/chromium" },
  ];
  let lastErr;
  for (const opts of attempts) {
    try {
      return await chromium.launch({ headless: true, ...opts });
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error("Could not launch Chrome/Chromium");
}

const styledSnapshotPath = path.join(
  siteRoot,
  "src",
  "generated",
  "og-bench-styled.json",
);

function readStyledSnapshot() {
  try {
    return JSON.parse(readFileSync(styledSnapshotPath, "utf8"));
  } catch {
    return null;
  }
}

async function snapshotStyledBrowser() {
  const cached = readStyledSnapshot();
  const skipBrowser =
    process.env.SKIP_BROWSER_BENCH === "1" || useCommittedArtifacts();
  if (skipBrowser) {
    if (cached?.fqOps && cached?.qsOps) {
      if (useCommittedArtifacts()) {
        console.log("CI: using committed styled-bench snapshot");
      }
      return cached;
    }
    throw new Error(
      "no og-bench-styled.json cache; run `bun run brand` locally and commit it",
    );
  }

  try {
    const server = await startOgBenchServer();
    const address = server.address();
    const origin = `http://127.0.0.1:${address.port}`;
    const browser = await launchChromium();
    try {
      const page = await browser.newPage();
      let pageErr;
      page.on("pageerror", (err) => {
        pageErr = err;
      });
      await page.goto(`${origin}/bench.html`, { waitUntil: "domcontentloaded" });
      const result = await page.waitForFunction(() => window.__ogStyledBench, {
        timeout: 30_000,
      });
      const data = await result.jsonValue();
      if (data.error) throw new Error(data.error);
      if (pageErr) throw pageErr;
      const snapshot = {
        fqOps: data.fqOps,
        qsOps: data.qsOps,
        updatedAt: new Date().toISOString(),
      };
      mkdirSync(path.dirname(styledSnapshotPath), { recursive: true });
      writeFileSync(
        styledSnapshotPath,
        `${JSON.stringify(snapshot, null, 2)}\n`,
      );
      console.log(
        `styled browser bench: fastqrjs ${snapshot.fqOps.toFixed(0)}/s · qr-code-styling ${snapshot.qsOps.toFixed(0)}/s`,
      );
      return snapshot;
    } finally {
      await browser.close();
      await new Promise((done) => server.close(done));
    }
  } catch (err) {
    if (cached?.fqOps && cached?.qsOps) {
      console.warn(
        `browser styled bench failed (${err instanceof Error ? err.message : err}); using cached snapshot`,
      );
      return cached;
    }
    throw err;
  }
}

async function snapshotThroughput() {
  const content = "https://fastqrjs.com/bench";
  const warmup = 6;
  const iterations = 24;
  const pngFq = () => generateDataUri(content, { scale: 8, quietZone: 2 });
  const pngQc = () =>
    QRCode.toDataURL(content, { type: "image/png", width: 200, margin: 2 });

  const pngFqMs = await timeMs(pngFq, warmup, iterations);
  const pngQcMs = await timeMs(pngQc, warmup, iterations);
  const styled = await snapshotStyledBrowser();

  const suite = (label, rows) => {
    const maxOps = Math.max(...rows.map((r) => r.ops));
    const baselineOps = Math.min(...rows.map((r) => r.ops));
    return {
      label,
      rows: rows.map((r) => ({
        ...r,
        rel: formatRel(r.ops, baselineOps),
        width: maxOps > 0 ? r.ops / maxOps : 0,
      })),
    };
  };

  return [
    suite("PNG vs qrcode · Node", [
      { name: "fastqrjs", ops: pngFqMs > 0 ? 1000 / pngFqMs : 0 },
      { name: "qrcode", ops: pngQcMs > 0 ? 1000 / pngQcMs : 0 },
    ]),
    suite("Styled vs qr-code-styling · browser", [
      { name: "fastqrjs", ops: styled.fqOps },
      { name: "qr-code-styling", ops: styled.qsOps },
    ]),
  ];
}

function ogBenchSvg(qr, layout, suites) {
  const heroSuite = suites.reduce((best, suite) => {
    const row = suite.rows.find((r) => r.name === "fastqrjs");
    const ratio = Number.parseFloat(row?.rel) || 0;
    const bestRatio = Number.parseFloat(best?.rel) || 0;
    return ratio > bestRatio ? { ...suite, rel: row.rel } : best;
  }, null);
  const hero = heroSuite?.rel
    ? `${heroSuite.rel} ${heroSuite.label.startsWith("PNG") ? "PNG" : "styled"}`
    : "";
  const qrSize = 220;
  const qrX = 930;
  const qrY = 72;

  const bars = [];
  let y = 292;
  for (const suite of suites) {
    bars.push(
      `<text x="72" y="${y}" font-family="IBM Plex Mono" font-size="15" font-weight="500" letter-spacing="0.08em" fill="${MUTED}">${suite.label}</text>`,
    );
    y += 18;
    for (const row of suite.rows) {
      const isFq = row.name === "fastqrjs";
      const fill = isFq ? ACCENT : LINE;
      const trackW = 620;
      const barW = Math.max(8, Math.round(row.width * trackW));
      const name =
        row.name === "qr-code-styling" ? "qr-code-styling" : row.name;
      bars.push(
        `<text x="72" y="${y + 16}" font-family="IBM Plex Mono" font-size="17" font-weight="600" fill="${isFq ? ACCENT : INK}">${name}</text>`,
        `<text x="692" y="${y + 16}" text-anchor="end" font-family="IBM Plex Mono" font-size="16" font-weight="500" fill="${MUTED}">${formatOps(row.ops)}${row.rel ? `  ${row.rel}` : ""}</text>`,
        `<rect x="72" y="${y + 26}" width="${trackW}" height="10" rx="5" fill="${LINE}"/>`,
        `<rect x="72" y="${y + 26}" width="${barW}" height="10" rx="5" fill="${fill}"/>`,
      );
      y += 58;
    }
    y += 8;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  ${ogDefs()}
  <rect width="1200" height="630" fill="${CANVAS}"/>
  <rect width="1200" height="630" fill="url(#glowA)"/>
  <rect width="1200" height="630" fill="url(#glowB)"/>
  <rect width="1200" height="630" fill="url(#dots)"/>
  <rect x="0" y="0" width="8" height="630" fill="${ACCENT}"/>

  <text x="72" y="78" font-family="IBM Plex Mono" font-size="18" font-weight="500" letter-spacing="0.18em" fill="${ACCENT}">${layout.kicker}</text>
  <text x="68" y="148" font-family="IBM Plex Mono" font-size="64" font-weight="600" fill="${INK}">${layout.headline}</text>
  ${hero ? `<text x="72" y="214" font-family="IBM Plex Mono" font-size="44" font-weight="600" fill="${ACCENT}">${hero}</text>` : ""}
  <text x="72" y="256" font-family="IBM Plex Sans" font-size="20" font-weight="600" fill="${MUTED}">PNG on Node · styled in Chromium</text>

  ${bars.join("")}

  <text x="72" y="598" font-family="IBM Plex Mono" font-size="20" font-weight="500" fill="${ACCENT}">${layout.urlLabel}</text>

  <rect x="${qrX - 18}" y="${qrY - 18}" width="${qrSize + 36}" height="${qrSize + 36}" rx="28" fill="${PANEL}" stroke="${LINE}" stroke-width="2"/>
  ${nestedSvg(qr, qrX, qrY, qrSize)}
  ${fqBadge(qrX + qrSize / 2, qrY + qrSize / 2, qrSize * 0.28)}
</svg>`;
}

function iconSvg(qr, size) {
  const inset = Math.round(size * 0.08);
  const qrSize = size - inset * 2;
  const badge = qrSize * 0.3;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${CANVAS}"/>
  ${nestedSvg(qr, inset, inset, qrSize)}
  ${fqBadge(size / 2, size / 2, badge)}
</svg>`;
}

mkdirSync(publicDir, { recursive: true });

const favicon = await generateSvg(SITE_URL, {
  width: 128,
  margin: 1,
  ecl: "H",
  dots: { type: "rounded", color: INK },
  cornersSquare: { type: "rounded", color: INK },
  cornersDot: { type: "dot", color: ACCENT },
  background: { color: CANVAS, round: 0.18 },
  image: { source: logo, size: 0.3, margin: 0 },
});
writeFileSync(path.join(publicDir, "favicon.svg"), favicon);

const fontFiles = await ensureFonts();
const qrForRaster = await qrSvg(SITE_URL, 512);
const applePng = rasterize(iconSvg(qrForRaster, 180), fontFiles, 180);
const icon512 = rasterize(iconSvg(qrForRaster, 512), fontFiles, 512);

writeFileSync(path.join(publicDir, "apple-touch-icon.png"), applePng);
writeFileSync(path.join(publicDir, "icon-512.png"), icon512);

const ogFiles = [];
let benchSuites = null;
for (const page of Object.values(PAGE_META)) {
  const qr = await qrSvg(page.og.qrUrl, 512);
  const svg =
    page.og.variant === "bench"
      ? ogBenchSvg(
          qr,
          page.og,
          (benchSuites ??= await snapshotThroughput()),
        )
      : ogSvg(qr, page.og);
  const png = rasterize(svg, fontFiles, 1200);
  const file = page.image.replace(/^\//, "");
  writeFileSync(path.join(publicDir, file), png);
  ogFiles.push(file);
}
writeFileSync(
  path.join(publicDir, "site.webmanifest"),
  `${JSON.stringify(
    {
      name: SITE_NAME,
      short_name: SITE_NAME,
      description: DEFAULT_DESCRIPTION,
      start_url: "/",
      display: "standalone",
      background_color: CANVAS,
      theme_color: CANVAS,
      icons: [
        {
          src: "/favicon.svg",
          sizes: "any",
          type: "image/svg+xml",
          purpose: "any",
        },
        {
          src: "/apple-touch-icon.png",
          sizes: "180x180",
          type: "image/png",
        },
        {
          src: "/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable",
        },
      ],
    },
    null,
    2,
  )}\n`,
);

for (const file of [
  "favicon.svg",
  "apple-touch-icon.png",
  "icon-512.png",
  ...ogFiles,
  "site.webmanifest",
]) {
  console.log(`wrote public/${file}`);
}
