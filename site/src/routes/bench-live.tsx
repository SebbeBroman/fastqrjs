import {
  createSignal,
  createMemo,
  For,
  Show,
  onCleanup,
  onSettled,
} from "solid-js";
import {
  warmUpLibraries,
  runBenchmarkBatch,
  BENCH_LABELS,
  LIB_LABELS,
  type BenchId,
  type BenchResult,
  type BenchSuiteProgress,
} from "~/lib/bench-runner";

const SUITE_ORDER: BenchId[] = ["png", "svg", "styled-svg"];

function formatRelative(ops: number, baselineOps: number): string {
  if (!baselineOps || !ops) return "—";
  const ratio = ops / baselineOps;
  if (ratio >= 10) return `${ratio.toFixed(0)}×`;
  if (ratio >= 2) return `${ratio.toFixed(1)}×`;
  return `${ratio.toFixed(2)}×`;
}

export default function BenchLive() {
  const [results, setResults] = createSignal<BenchResult[]>([]);
  const [progress, setProgress] = createSignal<BenchSuiteProgress | null>(null);
  const [running, setRunning] = createSignal(false);
  const [iterations, setIterations] = createSignal(40);
  const [autoLoop, setAutoLoop] = createSignal(false);
  const [status, setStatus] = createSignal("Warming up…");
  const [ready, setReady] = createSignal(false);

  let abort: AbortController | null = null;
  let loop = false;

  onSettled(() => {
    void bootstrap();
  });

  onCleanup(() => {
    loop = false;
    abort?.abort();
  });

  async function bootstrap() {
    setStatus("Loading libraries…");
    try {
      await warmUpLibraries();
      setReady(true);
      setStatus("Ready — starting first batch…");
    } catch (err) {
      setStatus(
        `Warm-up issue: ${err instanceof Error ? err.message : String(err)}`,
      );
      setReady(true);
    }

    await runBatch({ reset: true });
  }

  async function runBatch(options: { reset: boolean }) {
    if (options.reset) {
      abort?.abort();
      abort = new AbortController();
      setResults([]);
    } else if (!abort || abort.signal.aborted) {
      abort = new AbortController();
    }

    const signal = abort.signal;
    setRunning(true);
    setProgress(null);
    setStatus(options.reset ? "Running…" : "Adding iterations…");

    try {
      const final = await runBenchmarkBatch({
        iterations: iterations(),
        warmup: options.reset ? 3 : 0,
        previous: options.reset ? [] : results(),
        signal,
        onProgress: (p, partial) => {
          setProgress(p);
          setResults(partial);
          setStatus(
            p.status === "running"
              ? `${options.reset ? "Running" : "Adding"} ${p.label} · ${LIB_LABELS[p.lib]}…`
              : `Updated ${p.label} · ${LIB_LABELS[p.lib]}`,
          );
        },
      });
      setResults(final);
      if (!signal.aborted) {
        setStatus(options.reset ? "Done" : "Live — accumulating");
      }
    } catch (err) {
      setStatus(
        `Bench failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      if (!loop) {
        setRunning(false);
        setProgress(null);
      }
    }
  }

  async function startLoop() {
    if (loop || (running() && !autoLoop())) return;
    loop = true;
    setAutoLoop(true);
    setRunning(true);

    while (loop) {
      const first = results().length === 0;
      await runBatch({ reset: first });
      if (!loop) break;
      await new Promise((r) => setTimeout(r, 50));
    }

    setRunning(false);
    setProgress(null);
    setStatus("Stopped");
  }

  function stopLoop() {
    loop = false;
    setAutoLoop(false);
    abort?.abort();
  }

  const grouped = createMemo(() => {
    const map = new Map<BenchId, BenchResult[]>();
    for (const id of SUITE_ORDER) map.set(id, []);
    for (const r of results()) {
      map.get(r.id)?.push(r);
    }
    return SUITE_ORDER.map((id) => {
      const rows = map.get(id) ?? [];
      const valid = rows.filter((r) => !r.error && r.ops > 0);
      const baselineOps = valid.length
        ? Math.min(...valid.map((r) => r.ops))
        : 0;
      const bestOps = valid.length ? Math.max(...valid.map((r) => r.ops)) : 1;
      return {
        id,
        label: BENCH_LABELS[id],
        rows,
        baselineOps,
        bestOps,
      };
    });
  });

  const grandTotalOps = createMemo(() =>
    results().reduce((sum, r) => sum + r.samples, 0),
  );

  return (
    <div class="bench-live-slot">
      <div class="bench-toolbar panel">
        <div class="field" style={{ "margin-bottom": "0", "min-width": "7rem" }}>
          <label for="bench-iters">Batch size</label>
          <input
            id="bench-iters"
            type="number"
            min="5"
            max="500"
            step="5"
            value={iterations()}
            disabled={running() && !autoLoop()}
            onInput={(e) =>
              setIterations(
                Math.max(5, Math.min(500, Number(e.currentTarget.value) || 40)),
              )
            }
          />
        </div>
        <div class="btn-row" style={{ "margin-top": "0", "align-items": "end" }}>
          <button
            class="btn"
            type="button"
            disabled={!ready() || running()}
            onClick={() => {
              if (running()) return;
              void runBatch({ reset: true });
            }}
          >
            {running() && !autoLoop() ? "Running…" : "Run once"}
          </button>
          <Show
            when={autoLoop()}
            fallback={
              <button
                class="btn btn-ghost"
                type="button"
                disabled={!ready() || (running() && !autoLoop())}
                onClick={() => void startLoop()}
              >
                Loop live
              </button>
            }
          >
            <button class="btn btn-ghost" type="button" onClick={stopLoop}>
              Stop loop
            </button>
          </Show>
        </div>
        <p class="bench-status" aria-live="polite">
          {status()}
          <Show when={progress()}>
            {(p) => (
              <span class="bench-progress">
                {" "}
                · {p().label}/{LIB_LABELS[p().lib]}
              </span>
            )}
          </Show>
          <Show when={grandTotalOps() > 0}>
            <span class="bench-progress">
              {" "}
              · {grandTotalOps().toLocaleString()} ops
            </span>
          </Show>
        </p>
      </div>

      <h2 class="bench-section-title">Throughput</h2>
      <Show
        when={results().length > 0}
        fallback={
          <div class="bench-suites">
            <For each={SUITE_ORDER}>
              {(id) => (
                <article class="panel bench-suite is-skeleton">
                  <h3>{BENCH_LABELS[id]}</h3>
                  <p class="field-note muted">
                    {ready() ? "Starting…" : "Warming up libraries…"}
                  </p>
                </article>
              )}
            </For>
          </div>
        }
      >
        <div class="bench-suites">
          <For each={grouped()}>
            {(suite) => (
              <article class="panel bench-suite">
                <h3>{suite.label}</h3>
                <Show
                  when={suite.rows.length > 0}
                  fallback={<p class="field-note muted">Waiting…</p>}
                >
                  <ul class="bench-bars">
                    <For each={suite.rows}>
                      {(row) => (
                        <li
                          class={[
                            row.lib === "fastqrjs" && "is-fastqrjs",
                            row.error && "is-error",
                            !row.error &&
                              row.ops > 0 &&
                              row.ops === suite.bestOps &&
                              "is-leader",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          <div class="bench-bar-meta">
                            <span class="bench-lib">
                              {LIB_LABELS[row.lib]}
                              <Show when={!row.error && suite.baselineOps > 0}>
                                <span class="bench-rel">
                                  {formatRelative(row.ops, suite.baselineOps)}
                                </span>
                              </Show>
                            </span>
                            <Show
                              when={!row.error}
                              fallback={
                                <span class="preview-error">{row.error}</span>
                              }
                            >
                              <span class="bench-nums">
                                {row.ops.toFixed(0)} ops/s
                                <span class="muted">
                                  {" "}
                                  · {row.ms.toFixed(2)} ms
                                  {" · "}
                                  {row.samples.toLocaleString()} ops
                                  {" · "}
                                  {(row.totalMs / 1000).toFixed(2)}s
                                </span>
                              </span>
                            </Show>
                          </div>
                          <div
                            class="bench-bar-track"
                            aria-hidden={row.error ? "true" : "false"}
                          >
                            <div
                              class="bench-bar-fill"
                              style={{
                                width: row.error
                                  ? "0%"
                                  : `${Math.max(4, (row.ops / suite.bestOps) * 100)}%`,
                              }}
                            />
                          </div>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </article>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
