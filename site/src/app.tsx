import { createRouter, defineRoute, useLocation } from "@solidjs/router";
import { Loading } from "solid-js";
import { clientOnly } from "@solidjs/web";
import Docs from "~/routes/docs";
import Bench from "~/routes/bench";
import { useSocialHead } from "~/lib/head";
import "./app.css";

// Playground stays client-only (WASM + onSettled hydration).
const Playground = clientOnly(() => import("~/routes/playground"));

export const Router = createRouter({
  routes: [
    defineRoute({
      path: "/",
      component: () => (
        <Playground
          fallback={
            <section>
              <h1 class="page-title">Generate styled QR codes</h1>
              <p class="page-lead">Loading interactive QR editor…</p>
              <div class="playground">
                <div class="panel is-skeleton" style={{ "min-height": "24rem" }} />
                <div class="panel is-skeleton" style={{ "min-height": "20rem" }} />
              </div>
            </section>
          }
        />
      ),
    }),
    defineRoute({ path: "/bench", component: Bench }),
    defineRoute({ path: "/docs", component: Docs }),
  ],
});

export const { paths } = Router;

export default function App() {
  return (
    <Router>
      {(props) => {
        const location = useLocation();
        useSocialHead(() => location.pathname);

        return (
          <>
            <header class="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-canvas/80 px-4 py-3 backdrop-blur-xl sm:px-6 sm:py-4">
              <a
                href={paths()}
                class="inline-flex items-center gap-2 font-mono text-lg font-semibold tracking-[-0.03em]"
              >
                <img
                  class="size-6 shrink-0 rounded-[5px]"
                  src="/favicon.svg"
                  width="28"
                  height="28"
                  alt=""
                />
                fastqrjs
              </a>
              <nav class="flex items-center gap-3 text-sm sm:gap-4 sm:text-[0.95rem] [&_a]:text-muted [&_a]:transition-colors [&_a:hover]:text-ink [&_a[aria-current='page']]:text-ink [&_a[data-active]]:text-ink">
                <a href={paths()}>Playground</a>
                <a href={paths.bench}>Bench</a>
                <a href={paths.docs}>Docs</a>
                <a
                  href="https://github.com/SebbeBroman/fastqrjs"
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub
                </a>
              </nav>
            </header>
            <main class="mx-auto w-[min(1120px,calc(100%-2rem))] py-8 pb-16">
              <Loading
                fallback={<p class="text-muted">Loading page…</p>}
              >
                {props.children}
              </Loading>
            </main>
          </>
        );
      }}
    </Router>
  );
}
