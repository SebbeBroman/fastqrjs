/**
 * @typedef {{ title: string, description: string, image: string, imageAlt: string, og: OgLayout }} PageMeta
 * @typedef {{ variant?: "brand" | "bench", kicker: string, headline: string, lines: string[], chips: string[], urlLabel: string, qrUrl: string }} OgLayout
 */
export const SITE_ORIGIN = "https://fastqrjs.com";
export const SITE_NAME = "fastqrjs";
export const DEFAULT_DESCRIPTION =
  "Generate styled QR codes in JavaScript — branded SVG, logos, gradients, native Node, and WASM.";

/** @type {Record<string, PageMeta>} */
export const PAGE_META = {
  "/": {
    title: "fastqrjs — Generate styled QR codes",
    description: DEFAULT_DESCRIPTION,
    image: "/og-image.png",
    imageAlt: "fastqrjs — Generate styled QR codes for JavaScript",
    og: {
      kicker: "STYLED QR CODES",
      headline: "fastqrjs",
      lines: ["Generate branded QR codes.", "Logos, gradients, and style."],
      chips: ["styled", "logos", "svg"],
      urlLabel: "fastqrjs.com",
      qrUrl: "https://fastqrjs.com",
    },
  },
  "/bench": {
    title: "Bench — Fast QR codes for JavaScript",
    description:
      "Fast QR codes for JavaScript that run anywhere — native Node, WASM, and live throughput vs qrcode and qr-code-styling.",
    image: "/og-bench.png",
    imageAlt: "fastqrjs — Fast QR codes for JavaScript that run anywhere",
    og: {
      variant: "bench",
      kicker: "FAST QR FOR JS",
      headline: "Bench",
      lines: ["Fast QR codes for JavaScript.", "Native, WASM, runs anywhere."],
      chips: ["native", "wasm", "node"],
      urlLabel: "fastqrjs.com/bench",
      qrUrl: "https://fastqrjs.com/bench",
    },
  },
  "/docs": {
    title: "Docs — Fast QR codes for JavaScript",
    description:
      "Fast QR codes for JavaScript that run anywhere — native Node bindings, WASM, and a small API.",
    image: "/og-docs.png",
    imageAlt: "fastqrjs docs — Fast QR codes for JavaScript that run anywhere",
    og: {
      kicker: "FAST QR FOR JS",
      headline: "Docs",
      lines: ["Fast QR codes for JavaScript.", "Native, WASM, runs anywhere."],
      chips: ["native", "wasm", "node"],
      urlLabel: "fastqrjs.com/docs",
      qrUrl: "https://fastqrjs.com/docs",
    },
  },
};

export function metaForPath(pathname) {
  const path =
    pathname.endsWith("/") && pathname !== "/"
      ? pathname.slice(0, -1)
      : pathname;
  return PAGE_META[path] ?? PAGE_META["/"];
}

export function normalizePathname(pathname) {
  if (!pathname || pathname === "/") return "/";
  return pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

/** Production site origin, unless this HTML is being served on localhost. */
export function assetOrigin(requestUrl) {
  if (requestUrl) {
    try {
      const url = new URL(requestUrl);
      if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
        return url.origin;
      }
    } catch {
      // fall through
    }
  }
  return SITE_ORIGIN;
}

export function absoluteUrl(pathname = "/", origin = SITE_ORIGIN) {
  return new URL(pathname, origin).href;
}

export function socialUrls(pathname, requestUrl) {
  const path = normalizePathname(pathname);
  const meta = metaForPath(path);
  const origin = assetOrigin(requestUrl);
  return {
    page: absoluteUrl(path === "/" ? "/" : path, SITE_ORIGIN),
    image: absoluteUrl(meta.image, origin),
  };
}
