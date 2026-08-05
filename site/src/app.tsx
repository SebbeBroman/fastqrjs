import { createRouter, defineRoute } from "@solidjs/router";
import { Loading, onSettled } from "solid-js";
import { clientOnly } from "@solidjs/web";
import Docs from "~/routes/docs";
import Bench from "~/routes/bench";
import { ensureFavicon } from "~/lib/favicon";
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
              <h1 class="page-title">Playground</h1>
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
  onSettled(() => ensureFavicon());

  return (
    <Router>
      {(props) => (
        <>
          <header class="site-header">
            <a href={paths()} class="brand">
              <img
                class="brand-mark"
                src="/favicon.svg"
                width="28"
                height="28"
                alt=""
              />
              fastqrjs
            </a>
            <nav class="nav">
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
          <main class="site-main">
            <Loading
              fallback={<p class="loading">Loading page…</p>}
            >
              {props.children}
            </Loading>
          </main>
        </>
      )}
    </Router>
  );
}
