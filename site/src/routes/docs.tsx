import { readmeHtml } from "~/lib/readme";

export default function Docs() {
  return (
    <section>
      <h1 class="page-title">Documentation</h1>
      <p class="page-lead">
        Rendered from the repository README - same source of truth as the package docs.
      </p>
      <article class="docs" innerHTML={readmeHtml} />
    </section>
  );
}
