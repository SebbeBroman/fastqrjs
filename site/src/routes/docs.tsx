import { readmeHtml } from "~/lib/readme";

export default function Docs() {
  return (
    <section>
      <h1 class="page-title">Documentation</h1>
      <p class="page-lead">
        Fast QR codes for JavaScript that run anywhere — native Node, WASM,
        and a small API. Same source of truth as the package README.
      </p>
      <article class="docs" innerHTML={readmeHtml} />
    </section>
  );
}
