import { generateSvg, generateDataUri } from "fastqrjs";
import QRCode from "qrcode";
import QRCodeStyling from "qr-code-styling";

export type BenchId = "png" | "svg" | "styled-svg";

export type BenchLib = "fastqrjs" | "qrcode" | "qr-code-styling";

export type BenchResult = {
  id: BenchId;
  label: string;
  lib: BenchLib;
  /** Mean milliseconds per operation across all samples */
  ms: number;
  /** Operations per second from the cumulative mean */
  ops: number;
  /** Total operations timed so far */
  samples: number;
  /** Total wall time spent in timed iterations (ms) */
  totalMs: number;
  error?: string;
};

export type BenchSuiteProgress = {
  id: BenchId;
  label: string;
  lib: BenchLib;
  status: "running" | "done" | "error";
};

const CONTENT = "https://fastqrjs.com/bench";
const SIZE = 200;
const MARGIN = 2;

async function yieldToUi(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

async function timeBatch(
  fn: () => Promise<unknown>,
  iterations: number,
): Promise<{ elapsed: number; samples: number }> {
  const start = performance.now();
  for (let i = 0; i < iterations; i++) {
    await fn();
  }
  return {
    elapsed: performance.now() - start,
    samples: iterations,
  };
}

function mergeBatch(
  prev: BenchResult | undefined,
  batch: { elapsed: number; samples: number },
  meta: Pick<BenchResult, "id" | "label" | "lib">,
): BenchResult {
  const totalMs = (prev?.totalMs ?? 0) + batch.elapsed;
  const samples = (prev?.samples ?? 0) + batch.samples;
  const ms = samples > 0 ? totalMs / samples : 0;
  return {
    ...meta,
    totalMs,
    samples,
    ms,
    ops: ms > 0 ? 1000 / ms : 0,
  };
}

async function plainSvgFastqrjs(): Promise<string> {
  return generateSvg(CONTENT, { width: SIZE, margin: MARGIN });
}

async function plainSvgQrcode(): Promise<string> {
  return QRCode.toString(CONTENT, {
    type: "svg",
    width: SIZE,
    margin: MARGIN,
  });
}

async function styledSvgFastqrjs(): Promise<string> {
  return generateSvg(CONTENT, {
    width: SIZE,
    margin: MARGIN,
    dots: { type: "rounded", color: "#0c0e12" },
    cornersSquare: { type: "rounded", color: "#0c0e12" },
    cornersDot: { type: "dot", color: "#0c0e12" },
    background: { color: "#ffffff" },
  });
}

async function styledSvgQrCodeStyling(): Promise<unknown> {
  const qr = new QRCodeStyling({
    width: SIZE,
    height: SIZE,
    type: "svg",
    data: CONTENT,
    margin: MARGIN,
    qrOptions: { errorCorrectionLevel: "M" },
    dotsOptions: { type: "rounded", color: "#0c0e12" },
    cornersSquareOptions: { type: "extra-rounded", color: "#0c0e12" },
    cornersDotOptions: { type: "dot", color: "#0c0e12" },
    backgroundOptions: { color: "#ffffff" },
  });
  return qr.getRawData("svg");
}

async function pngFastqrjs(): Promise<string> {
  return generateDataUri(CONTENT, { scale: 8, quietZone: MARGIN });
}

async function pngQrcode(): Promise<string> {
  return QRCode.toDataURL(CONTENT, {
    type: "image/png",
    width: SIZE,
    margin: MARGIN,
  });
}

type Case = {
  id: BenchId;
  label: string;
  lib: BenchLib;
  run: () => Promise<unknown>;
};

const CASES: Case[] = [
  {
    id: "png",
    label: "PNG",
    lib: "fastqrjs",
    run: pngFastqrjs,
  },
  {
    id: "png",
    label: "PNG",
    lib: "qrcode",
    run: pngQrcode,
  },
  {
    id: "svg",
    label: "SVG",
    lib: "fastqrjs",
    run: plainSvgFastqrjs,
  },
  {
    id: "svg",
    label: "SVG",
    lib: "qrcode",
    run: plainSvgQrcode,
  },
  {
    id: "styled-svg",
    label: "Styled SVG",
    lib: "fastqrjs",
    run: styledSvgFastqrjs,
  },
  {
    id: "styled-svg",
    label: "Styled SVG",
    lib: "qr-code-styling",
    run: styledSvgQrCodeStyling,
  },
];

function caseKey(id: BenchId, lib: BenchLib): string {
  return `${id}::${lib}`;
}

export async function warmUpLibraries(): Promise<void> {
  await Promise.allSettled([
    plainSvgFastqrjs(),
    plainSvgQrcode(),
    styledSvgQrCodeStyling(),
  ]);
}

/**
 * Run one batch of `iterations` for every case, optionally merging into
 * existing cumulative results (used by Loop live).
 */
export async function runBenchmarkBatch(options: {
  iterations?: number;
  /** Warmup only when starting from empty results */
  warmup?: number;
  previous?: BenchResult[];
  onProgress?: (progress: BenchSuiteProgress, results: BenchResult[]) => void;
  signal?: AbortSignal;
}): Promise<BenchResult[]> {
  const iterations = options.iterations ?? 40;
  const warmup = options.warmup ?? 0;
  const byKey = new Map(
    (options.previous ?? []).map((r) => [caseKey(r.id, r.lib), r]),
  );
  const results: BenchResult[] = [...(options.previous ?? [])];

  const upsert = (next: BenchResult) => {
    const key = caseKey(next.id, next.lib);
    const idx = results.findIndex((r) => caseKey(r.id, r.lib) === key);
    if (idx >= 0) results[idx] = next;
    else results.push(next);
    byKey.set(key, next);
  };

  for (const c of CASES) {
    if (options.signal?.aborted) break;
    const meta = { id: c.id, label: c.label, lib: c.lib };
    options.onProgress?.(
      { ...meta, status: "running" },
      results.map((r) => ({ ...r })),
    );
    await yieldToUi();

    try {
      const existing = byKey.get(caseKey(c.id, c.lib));
      if (!existing && warmup > 0) {
        for (let i = 0; i < warmup; i++) await c.run();
        await yieldToUi();
      }

      const batch = await timeBatch(c.run, iterations);
      const next = mergeBatch(existing, batch, meta);
      upsert(next);
      options.onProgress?.(
        { ...meta, status: "done" },
        results.map((r) => ({ ...r })),
      );
    } catch (err) {
      const next: BenchResult = {
        ...meta,
        ms: 0,
        ops: 0,
        samples: byKey.get(caseKey(c.id, c.lib))?.samples ?? 0,
        totalMs: byKey.get(caseKey(c.id, c.lib))?.totalMs ?? 0,
        error: err instanceof Error ? err.message : String(err),
      };
      upsert(next);
      options.onProgress?.(
        { ...meta, status: "error" },
        results.map((r) => ({ ...r })),
      );
    }
  }

  return results.map((r) => ({ ...r }));
}

export const BENCH_LABELS: Record<BenchId, string> = {
  png: "PNG",
  svg: "SVG",
  "styled-svg": "Styled SVG",
};

export const LIB_LABELS: Record<BenchLib, string> = {
  fastqrjs: "fastqrjs",
  qrcode: "qrcode",
  "qr-code-styling": "qr-code-styling",
};
