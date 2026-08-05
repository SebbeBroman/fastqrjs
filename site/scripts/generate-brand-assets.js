/**
 * Generate favicon / brand mark with fastqrjs (styled QR → https://fastqrjs.com).
 * Matches playground "with logo" preview, inverted for dark UI:
 * dark site bg, light modules, accent corner dots + center FQ mark.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateSvg } from "fastqrjs";

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(siteRoot, "public");

const logo = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#d4ff4a"/><text x="32" y="42" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="26" font-weight="700" fill="#10140a">FQ</text></svg>`.replace(
    /\s+/g,
    " ",
  ),
)}`;

const svg = await generateSvg("https://fastqrjs.com", {
  width: 128,
  margin: 1,
  ecl: "H",
  dots: { type: "rounded", color: "#e8ecf1" },
  cornersSquare: { type: "rounded", color: "#e8ecf1" },
  cornersDot: { type: "dot", color: "#d4ff4a" },
  background: { color: "#0c0e12", round: 0.18 },
  image: { source: logo, size: 0.3, margin: 0 },
});

mkdirSync(publicDir, { recursive: true });
const out = path.join(publicDir, "favicon.svg");
writeFileSync(out, svg);
console.log(`wrote ${path.relative(siteRoot, out)} (${svg.length} bytes)`);
