import {
  For,
  Loading,
  Errored,
  Repeat,
  createMemo,
} from "solid-js";
import { clientOnly } from "@solidjs/web";
import {
  fetchPackageSizes,
  formatBytes,
  type PackageSize,
} from "~/lib/bundle-size";

const BenchLive = clientOnly(() => import("~/routes/bench-live"));

const SIZE_PLACEHOLDERS = ["fastqrjs", "qrcode", "qr-code-styling"] as const;
const SUITE_PLACEHOLDERS = ["PNG", "SVG", "Styled SVG"] as const;

function PackageSizeCards() {
  // Async memo suspends until the browser has resolved current npm metadata.
  const packages = createMemo(() => fetchPackageSizes());

  return (
    <div class="bench-size-grid">
      <For each={packages() as PackageSize[]}>
        {(pkg) => (
          <article class="panel bench-size-card">
            <h3>
              <a
                class="group inline-flex items-center gap-1.5"
                href={pkg.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`${pkg.name} on npm (opens in a new tab)`}
              >
                <span class="underline decoration-line underline-offset-4 transition-colors group-hover:decoration-accent">
                  {pkg.name}
                </span>
                <span
                  class="text-[0.75em] text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                  aria-hidden="true"
                >
                  ↗
                </span>
              </a>
            </h3>
            <p class="bench-version">v{pkg.version}</p>
            <dl class="bench-size-stats">
              <div>
                <dt>Package</dt>
                <dd>{formatBytes(pkg.selfSize)}</dd>
              </div>
              <div>
                <dt>Install</dt>
                <dd>{formatBytes(pkg.totalSize)}</dd>
              </div>
            </dl>
            <p class="field-note muted">
              {pkg.dependencyCount} transitive deps · npm estimate
            </p>
          </article>
        )}
      </For>
    </div>
  );
}

function SizeSkeleton() {
  return (
    <div class="bench-size-grid" aria-hidden="true">
      <For each={[...SIZE_PLACEHOLDERS]}>
        {(name) => (
          <article class="panel bench-size-card is-skeleton">
            <h3>{name}</h3>
            <p class="bench-version skeleton-line skeleton-line-sm" />
            <dl class="bench-size-stats">
              <div>
                <dt>Package</dt>
                <dd class="skeleton-line" />
              </div>
              <div>
                <dt>Install</dt>
                <dd class="skeleton-line" />
              </div>
            </dl>
            <p class="field-note muted">Calculating from npm…</p>
          </article>
        )}
      </For>
    </div>
  );
}

function LiveSkeleton() {
  return (
    <div class="bench-live-slot" aria-busy="true">
      <div class="bench-toolbar panel is-skeleton">
        <div class="field" style={{ "margin-bottom": "0", "min-width": "7rem" }}>
          <label>Batch size</label>
          <div class="skeleton-line skeleton-input" />
        </div>
        <div class="btn-row" style={{ "margin-top": "0", "align-items": "end" }}>
          <span class="btn is-skeleton-btn">Run once</span>
          <span class="btn btn-ghost is-skeleton-btn">Loop live</span>
        </div>
        <p class="bench-status">Loading benchmark runtime…</p>
      </div>

      <h2 class="bench-section-title">Throughput</h2>
      <div class="bench-suites">
        <For each={[...SUITE_PLACEHOLDERS]}>
          {(label) => (
            <article class="panel bench-suite is-skeleton">
              <h3>{label}</h3>
              <ul class="bench-bars">
                <Repeat count={2}>
                  {() => (
                    <li>
                      <div class="bench-bar-meta">
                        <span class="skeleton-line skeleton-line-sm" />
                        <span class="skeleton-line skeleton-line-md" />
                      </div>
                      <div class="bench-bar-track">
                        <div class="bench-bar-fill" style={{ width: "35%" }} />
                      </div>
                    </li>
                  )}
                </Repeat>
              </ul>
            </article>
          )}
        </For>
      </div>
    </div>
  );
}

export default function Bench() {
  return (
    <section class="bench">
      <h1 class="page-title">Bench</h1>
      <p class="page-lead">
        Live browser benchmarks:{" "}
        <code>fastqrjs</code> vs <code>qrcode</code> and{" "}
        <code>qr-code-styling</code>. Timings run on your machine; package /
        install sizes are calculated in your browser from the{" "}
        <a href="https://registry.npmjs.org" target="_blank" rel="noreferrer">
          npm registry
        </a>{" "}
        for the latest releases.
      </p>

      <h2 class="bench-section-title">Latest package sizes</h2>
      <Errored
        fallback={(err) => (
          <p class="preview-error">
            Couldn’t load package sizes: {String(err())}
          </p>
        )}
      >
        <Loading fallback={<SizeSkeleton />}>
          <PackageSizeCards />
        </Loading>
      </Errored>

      <BenchLive fallback={<LiveSkeleton />} />

      <p class="field-note muted bench-footnote">
        Order: PNG → SVG → styled SVG. Relative × is vs the slowest library in
        that suite. Install size is an unpacked-metadata estimate for Linux x64,
        cached in this browser for one hour. Loop live keeps adding batch
        iterations to the same totals. Results vary by device and browser.
      </p>
    </section>
  );
}
